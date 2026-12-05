"""Platform paketini ZIP olarak yaz ve macOS framework bağlantılarını koru."""
import os
import stat
import sys
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

source = Path(sys.argv[1])
target = Path(sys.argv[2])
with ZipFile(target, "w", ZIP_DEFLATED, compresslevel=3) as output:
    for directory, subdirs, files in os.walk(source):
        base = Path(directory)
        subdirs.sort()
        paths = sorted([*files, *(name for name in subdirs if (base / name).is_symlink())])
        for name in paths:
            item = base / name
            relative = item.relative_to(source.parent).as_posix()
            if item.is_symlink():
                info = ZipInfo(relative)
                info.create_system = 3
                info.external_attr = (stat.S_IFLNK | 0o777) << 16
                output.writestr(info, os.readlink(item))
            else:
                output.write(item, relative)
