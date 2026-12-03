import ghanaHierarchy from '@/lib/data/ghana-administrative-hierarchy.json';

type LocalName = { en: string; local?: string };
type GhanaTown = { id: string; name: LocalName };
type GhanaDistrict = { id: string; name: LocalName; town: GhanaTown[] };
type GhanaRegion = { id: string; name: LocalName; district: GhanaDistrict[] };

const regions = (ghanaHierarchy as { data: GhanaRegion[] }).data;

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
