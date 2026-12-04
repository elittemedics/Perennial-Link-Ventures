import ghanaHierarchy from '@/lib/data/ghana-administrative-hierarchy.json';
import ghanaTownLocations from '@/lib/data/ghana-town-locations.json';

type LocalName = { en: string; local?: string };
type GhanaTown = { id: string; name: LocalName };
type GhanaDistrict = { id: string; name: LocalName; town: GhanaTown[] };
type GhanaRegion = { id: string; name: LocalName; district: GhanaDistrict[] };

type ExpandedRegion = { name: string; districts: { name: string; towns: string[] }[] };
const baseRegions = (ghanaHierarchy as { data: GhanaRegion[] }).data;
const expandedRegions = ghanaTownLocations as ExpandedRegion[];
const normalizeDivisionName = (value: string) => value.toLowerCase()
  .replace(/&/g, 'and')
  .replace(/[^a-z0-9]+/g, '');
const normalizeDistrictName = (value: string) => normalizeDivisionName(value)
  .replace(/municipalassembly|municipal|metropolitanassembly|metropolitan|metropolis|district|municipality/g, '');
const regionAliases: Record<string, string> = { 'Northern East': 'North East' };

// Supplement the smaller administrative list with the larger GeoNames-based
// town dataset. District matching keeps the existing region and district IDs;
// any place not confidently matched remains available via the custom-town option.
const regions = baseRegions.map((region) => {
  const expanded = expandedRegions.find((candidate) => normalizeDivisionName(candidate.name)
    === normalizeDivisionName(regionAliases[region.name.en] || region.name.en));
  if (!expanded) return region;
  const districts = region.district.map((district) => {
    const candidates = expanded.districts.filter((candidate) => normalizeDistrictName(candidate.name)
      === normalizeDistrictName(district.name.en));
    if (candidates.length !== 1) return district;
    const knownNames = new Set(district.town.map((town) => normalizeDivisionName(town.name.en)));
    const addedNames = new Set<string>();
    const addedTowns = candidates[0].towns
      .filter((name) => {
        const normalized = normalizeDivisionName(name);
        if (!normalized || knownNames.has(normalized) || addedNames.has(normalized)) return false;
        addedNames.add(normalized);
        return true;
      })
      .map((name) => ({ id: `${district.id}_${normalizeDivisionName(name)}`, name: { en: name, slug: normalizeDivisionName(name) } }));
    return { ...district, town: [...district.town, ...addedTowns] };
  });
  return { ...region, district: districts };
});

export function getGhanaRegions() {
  return regions.map(({ id, name }) => ({ id, name: name.en }));
}

export function getGhanaDistricts(regionId: string) {
  return regions.find((region) => region.id === regionId)?.district
    .map(({ id, name }) => ({ id, name: name.en })) || [];
}

export function getGhanaTowns(regionId: string, districtId: string) {
  return regions.find((region) => region.id === regionId)?.district
    .find((district) => district.id === districtId)?.town
    .map(({ id, name }) => ({ id, name: name.en })) || [];
}

export function isValidGhanaAddress(regionName: string, districtName: string, townName: string) {
  const region = regions.find((entry) => entry.name.en === regionName);
  const district = region?.district.find((entry) => entry.name.en === districtName);
  return Boolean(region && district && townName.trim().length >= 2 && townName.trim().length <= 100);
}
