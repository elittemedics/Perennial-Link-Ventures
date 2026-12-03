import { NextRequest, NextResponse } from 'next/server';
import { getGhanaDistricts, getGhanaRegions, getGhanaTowns } from '@/lib/ghana-locations';

export function GET(req: NextRequest) {
  const regionId = req.nextUrl.searchParams.get('regionId');
  const districtId = req.nextUrl.searchParams.get('districtId');
  if (!regionId) return NextResponse.json({ success: true, regions: getGhanaRegions() }, { headers: { 'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800' } });
  if (!districtId) return NextResponse.json({ success: true, districts: getGhanaDistricts(regionId) }, { headers: { 'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800' } });
  return NextResponse.json({ success: true, towns: getGhanaTowns(regionId, districtId) }, { headers: { 'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800' } });
}
