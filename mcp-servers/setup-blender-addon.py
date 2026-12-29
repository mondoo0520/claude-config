# Run by: blender --background --python setup-blender-addon.py
# Builds the official Blender Lab add-on from the cloned repo, installs and enables it.
import os, subprocess, sys
import bpy

here = os.path.dirname(os.path.abspath(__file__))
source = os.path.join(here, "blender", "addon", "blender_mcp_addon")
package = os.path.join(here, "blender-mcp-addon.zip")

subprocess.run([bpy.app.binary_path, "--command", "extension", "build",
                "--source-dir", source, "--output-filepath", package], check=True)

# The add-on refuses to open its local socket while online access is off.
bpy.context.preferences.system.use_online_access = True
bpy.ops.extensions.package_install_files(filepath=package, repo="user_default", enable_on_install=True)
bpy.ops.wm.save_userpref()

name = "bl_ext.user_default.mcp"
addon = bpy.context.preferences.addons.get(name)
print("RESULT enabled:", bool(addon),
      "| host/port:", addon and (addon.preferences.host, addon.preferences.port),
      "| autostart:", addon and addon.preferences.use_autostart,
      "| online:", bpy.context.preferences.system.use_online_access)
print("RESULT config:", bpy.utils.user_resource("CONFIG"))
sys.stdout.flush()
