#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <string.h>
#include <errno.h>
#include <unistd.h>
#include <fcntl.h>
#include <linux/limits.h>
#include <gio/gio.h>
#include <gio/gunixfdlist.h>
#include <ventoy_define.h>
#include <ventoy_util.h>

#define UDISKS2_NAME    "org.freedesktop.UDisks2"
#define UDISKS2_PATH    "/org/freedesktop/UDisks2"

/* in ventoy_http.c */
int ventoy_code_get_cur_show_all(void);

static GDBusConnection * udisks2_get_bus(void)
{
    GError *error = NULL;
    static GDBusConnection *bus = NULL;

    if (bus == NULL)
    {
        bus = g_bus_get_sync(G_BUS_TYPE_SYSTEM, NULL, &error);
        if (bus == NULL)
        {
            vlog("failed to connect to the system bus: %s\n", error->message);
            g_error_free(error);
            return NULL;
        }

        /* the default is to exit, but not in the middle of writing a disk */
        g_dbus_connection_set_exit_on_close(bus, FALSE);
    }

    return bus;
}

static GVariant * udisks2_call(const char *object, const char *interface, const char *method,
                               GVariant *param, const char *type, GUnixFDList **fdlist)
{
    GError *error = NULL;
    GVariant *reply = NULL;
    GDBusConnection *bus = NULL;

    g_variant_ref_sink(param);

    bus = udisks2_get_bus();
    if (bus)
    {
        /* no timeout, the reply may have to wait until the user has typed the password */
        reply = g_dbus_connection_call_with_unix_fd_list_sync(bus, UDISKS2_NAME, object, interface, method,
            param, G_VARIANT_TYPE(type), G_DBUS_CALL_FLAGS_NONE, G_MAXINT, NULL, fdlist, NULL, &error);
        if (reply == NULL)
        {
            vlog("UDisks2 %s failed for %s: %s\n", method, object, error->message);
            g_error_free(error);
        }
    }

    g_variant_unref(param);
    return reply;
}

/* /dev/sdb --> /org/freedesktop/UDisks2/block_devices/sdb */
static char * udisks2_get_object(const char *devpath)
{
    char *object = NULL;
    GVariant *list = NULL;
    GVariant *reply = NULL;

    reply = udisks2_call(UDISKS2_PATH "/Manager", UDISKS2_NAME ".Manager", "ResolveDevice",
                         g_variant_new_parsed("({'path': <%s>}, @a{sv} {})", devpath), "(ao)", NULL);
    if (reply)
    {
        list = g_variant_get_child_value(reply, 0);
        if (g_variant_n_children(list) == 1)
        {
            g_variant_get_child(list, 0, "o", &object);
        }
        else
        {
            vlog("UDisks2 does not know %s\n", devpath);
        }

        g_variant_unref(list);
        g_variant_unref(reply);
    }

    return object;
}

/* same check as in ventoy_get_dev_type */
static int udisks2_is_usb_disk(const char *devpath)
{
    char syspath[128];
    char dstpath[PATH_MAX] = {0};

    scnprintf(syspath, "/sys/block/%s", devpath + strlen("/dev/"));
    return readlink(syspath, dstpath, sizeof(dstpath) - 1) > 0 && strstr(dstpath, "/usb");
}

int ventoy_disk_open(const char *devpath, int flags)
{
    int fd = -1;
    int handle = 0;
    int writable = ((flags & O_ACCMODE) != O_RDONLY);
    char *object = NULL;
    GVariant *param = NULL;
    GVariant *reply = NULL;
    GUnixFDList *fdlist = NULL;

    /* reading a disk needs the password too, so don't read the disks that are not shown */
    if (writable || ventoy_code_get_cur_show_all() || udisks2_is_usb_disk(devpath))
    {
        object = udisks2_get_object(devpath);
    }

    if (object)
    {
        /* With O_EXCL we don't get a disk that is in use, and nobody can mount it while we write */
        param = g_variant_new_parsed("(%s, {'flags': <%i>})", writable ? "rw" : "r",
                                     writable ? (O_CLOEXEC | O_EXCL) : O_CLOEXEC);
        reply = udisks2_call(object, UDISKS2_NAME ".Block", "OpenDevice", param, "(h)", &fdlist);
        if (reply)
        {
            g_variant_get(reply, "(h)", &handle);
            fd = fdlist ? g_unix_fd_list_get(fdlist, handle, NULL) : -1;
            g_variant_unref(reply);
        }

        g_clear_object(&fdlist);
        g_free(object);
    }

    if (fd < 0)
    {
        errno = EACCES;
    }

    return fd;
}

/*
 * UDisks2 may ask for the password again if we really close and reopen the disk, and somebody
 * else could take it in between. So just make sure that the next read is not from the cache.
 */
int ventoy_disk_reopen(int fd, const char *devpath, int flags)
{
    (void)devpath;
    (void)flags;

    posix_fadvise(fd, 0, 0, POSIX_FADV_DONTNEED);
    lseek(fd, 0, SEEK_SET);

    return fd;
}

/* number of mount points if the object is the disk itself or one of its partitions */
static int udisks2_get_mount_count(const char *disk, const char *object, GVariant *interfaces)
{
    int count = 0;
    char *table = NULL;
    GVariant *mounts = NULL;
    GVariant *partition = NULL;
    GVariant *filesystem = NULL;

    partition = g_variant_lookup_value(interfaces, UDISKS2_NAME ".Partition", G_VARIANT_TYPE_VARDICT);
    if (partition)
    {
        g_variant_lookup(partition, "Table", "o", &table);
        g_variant_unref(partition);
    }

    filesystem = g_variant_lookup_value(interfaces, UDISKS2_NAME ".Filesystem", G_VARIANT_TYPE_VARDICT);
    if (filesystem)
    {
        mounts = g_variant_lookup_value(filesystem, "MountPoints", G_VARIANT_TYPE_BYTESTRING_ARRAY);
        if (mounts)
        {
            if (strcmp(disk, object) == 0 || g_strcmp0(disk, table) == 0)
            {
                count = (int)g_variant_n_children(mounts);
            }
            g_variant_unref(mounts);
        }
        g_variant_unref(filesystem);
    }

    g_free(table);
    return count;
}

/* returns the number of mount points before the unmount, or -1 if UDisks2 can not tell */
static int udisks2_check_mount(const char *devpath, int unmount)
{
    int i;
    int count = 0;
    int total = -1;
    char *disk = NULL;
    const char *object = NULL;
    GVariant *done = NULL;
    GVariant *reply = NULL;
    GVariant *interfaces = NULL;
    GVariantIter *iter = NULL;

    disk = udisks2_get_object(devpath);
    if (disk == NULL)
    {
        return -1;
    }

    reply = udisks2_call(UDISKS2_PATH, "org.freedesktop.DBus.ObjectManager", "GetManagedObjects",
                         g_variant_new("()"), "(a{oa{sa{sv}}})", NULL);
    if (reply)
    {
        total = 0;
        g_variant_get(reply, "(a{oa{sa{sv}}})", &iter);
        while (g_variant_iter_loop(iter, "{&o@a{sa{sv}}}", &object, &interfaces))
        {
            count = udisks2_get_mount_count(disk, object, interfaces);
            total += count;

            /* each call unmounts one mount point */
            for (i = 0; unmount && i < count; i++)
            {
                done = udisks2_call(object, UDISKS2_NAME ".Filesystem", "Unmount",
                                    g_variant_new_parsed("(@a{sv} {},)"), "()", NULL);
                if (done == NULL)
                {
                    break;
                }

                vdebug("unmount <%s> [ success ]\n", object);
                g_variant_unref(done);
            }
        }

        g_variant_iter_free(iter);
        g_variant_unref(reply);
    }

    g_free(disk);
    return total;
}

int ventoy_is_disk_mounted(const char *devpath)
{
    /* if UDisks2 can not tell, treat it as mounted so that the disk is not touched */
    return udisks2_check_mount(devpath, 0) != 0;
}

int ventoy_try_umount_disk(const char *devpath)
{
    udisks2_check_mount(devpath, 1);
    return 0;
}

int ventoy_is_disk_4k_native(const char *disk)
{
    int rc = 0;
    char logsector[16] = {0};
    char physector[16] = {0};

    ventoy_get_sys_file_line(logsector, sizeof(logsector), "/sys/block/%s/queue/logical_block_size", disk);
    ventoy_get_sys_file_line(physector, sizeof(physector), "/sys/block/%s/queue/physical_block_size", disk);

    if (strcmp(logsector, "4096") == 0 && strcmp(physector, "4096") == 0)
    {
        rc = 1;
    }

    vdebug("is 4k native disk <%s> <%d>\n", disk, rc);
    return rc;
}
