import 'package:flutter/foundation.dart';

/// Port of src/lib/map-tiles.ts. The base map is the same self-hosted Protomaps
/// file the website draws (Karnataka and Tamil Nadu, OpenStreetMap data), read
/// over HTTPS by byte range. No API key, no quota. If the file cannot be opened
/// the map falls back to plain OpenStreetMap tiles so it is never blank.
class TileConfig {
  final String urlTemplate;
  final String attribution;
  final double maxZoom;
  const TileConfig({
    required this.urlTemplate,
    required this.attribution,
    required this.maxZoom,
  });
}

/// Served by the website from /tiles (see public/tiles/SOURCE.txt there).
const String vectorTilesUrl = 'https://philatrail.com/tiles/south-india.pmtiles';

/// Sent with raster fallback requests, as OpenStreetMap's tile policy asks for an identifying client.
const Map<String, String> tileHeaders = {'Referer': 'https://philatrail.com/'};

const TileConfig _vectorConfig = TileConfig(
  urlTemplate: '',
  attribution: '© OpenStreetMap contributors · Protomaps',
  maxZoom: 18,
);

/// Free OpenStreetMap tile server: fallback only. Rate-limited, no SLA.
const TileConfig _osmConfig = TileConfig(
  urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  attribution: '© OpenStreetMap contributors',
  maxZoom: 19,
);

/// Set once the vector file could not be opened. The map then shows raster
/// OpenStreetMap tiles. App-wide so the attribution line names whoever is
/// actually serving the tiles.
final ValueNotifier<bool> tilesRefused = ValueNotifier<bool>(false);

/// The config whose tiles are on screen right now.
TileConfig activeTileConfig() => tilesRefused.value ? _osmConfig : _vectorConfig;
