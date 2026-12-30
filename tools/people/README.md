# Campus people

`work/campus-people.bin`, `work/campus-people.jpg` and `work/campus-people-alpha.png` hold the six walking bodies. They are generated from [MakeHuman / MPFB](https://static.makehumancommunity.org/mpfb.html) and its CC0 asset packs, then reduced to one skinned mesh per person.

You only need this folder to change a body, its clothes or its hair. Blender with the MPFB add-on, Python with NumPy and OpenCV, and the unpacked CC0 assets are required.

```sh
export MPFB_ASSETS=/path/to/assets_cc0
mkdir -p cache
blender --background --addons bl_ext.user_default.mpfb --python tools/people/build.py -- "$PWD/cache" ma
# repeat for fa mb fb mc fc, then
python3 tools/people/pack.py work
```

`pack.py` reads `cache/` in the current folder.
