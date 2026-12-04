# Ghana towns dataset attribution

`ghana-town-locations.json` is from [EricBidopa/ghana-geo-data](https://github.com/EricBidopa/ghana-geo-data), which compiles Ghana district structure and capitals from Wikipedia's “Districts of Ghana” article and additional place names from GeoNames (`GH.zip`).

- Dataset license: [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- District list and capitals are derived from CC BY-SA 4.0 material; additional places are from GeoNames under CC BY 4.0.
- GeoNames places are assigned to the nearest district capital. This is an approximation, not an official boundary match; keep the custom-town input available for towns that are missing or assigned differently.
- Dataset methodology and required upstream notices: [source README](https://github.com/EricBidopa/ghana-geo-data/blob/main/README.md), [source notice](https://github.com/EricBidopa/ghana-geo-data/blob/main/NOTICE.md), and [data license](https://github.com/EricBidopa/ghana-geo-data/blob/main/LICENSE-DATA.md).

The application uses the dataset to add location suggestions at runtime while retaining the marketplace's existing region and district identifiers.
