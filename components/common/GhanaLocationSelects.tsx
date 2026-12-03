'use client';

import { useEffect, useState } from 'react';

type LocationOption = { id: string; name: string };
type Props = { region: string; district: string; town: string; onChange: (field: 'region' | 'district' | 'town', value: string) => void };

async function loadOptions(url: string, key: 'regions' | 'districts' | 'towns') {
  const response = await fetch(url, { cache: 'force-cache' });
  if (!response.ok) return [] as LocationOption[];
  const data = await response.json();
  return (data[key] || []) as LocationOption[];
}

export default function GhanaLocationSelects({ region, district, town, onChange }: Props) {
  const [regions, setRegions] = useState<LocationOption[]>([]);
  const [districts, setDistricts] = useState<LocationOption[]>([]);
  const [towns, setTowns] = useState<LocationOption[]>([]);
  const [otherTown, setOtherTown] = useState('');
  const [isOtherTown, setIsOtherTown] = useState(false);

  useEffect(() => {
    let active = true;
    const hydrate = async () => {
      const regionRows = await loadOptions('/api/v1/locations/ghana', 'regions');
      if (!active) return;
      setRegions(regionRows);
      const regionId = regionRows.find((item) => item.name === region)?.id;
      if (!regionId) return;
      const districtRows = await loadOptions(`/api/v1/locations/ghana?regionId=${encodeURIComponent(regionId)}`, 'districts');
      if (!active) return;
      setDistricts(districtRows);
      const districtId = districtRows.find((item) => item.name === district)?.id;
      if (!districtId) return;
      const townRows = await loadOptions(`/api/v1/locations/ghana?regionId=${encodeURIComponent(regionId)}&districtId=${encodeURIComponent(districtId)}`, 'towns');
      if (!active) return;
      setTowns(townRows);
      if (town && !townRows.some((item) => item.name === town)) { setIsOtherTown(true); setOtherTown(town); }
      else { setIsOtherTown(false); setOtherTown(''); }
    };
    void hydrate();
    return () => { active = false; };
  }, [region, district, town]);

  const selectedRegionId = regions.find((item) => item.name === region)?.id || '';
  const selectedDistrictId = districts.find((item) => item.name === district)?.id || '';

  const changeRegion = async (name: string) => {
    onChange('region', name); onChange('district', ''); onChange('town', '');
    setDistricts([]); setTowns([]); setIsOtherTown(false); setOtherTown('');
    const id = regions.find((item) => item.name === name)?.id;
    if (id) setDistricts(await loadOptions(`/api/v1/locations/ghana?regionId=${encodeURIComponent(id)}`, 'districts'));
  };

  const changeDistrict = async (name: string) => {
    onChange('district', name); onChange('town', '');
    setTowns([]); setIsOtherTown(false); setOtherTown('');
    const id = districts.find((item) => item.name === name)?.id;
    if (selectedRegionId && id) setTowns(await loadOptions(`/api/v1/locations/ghana?regionId=${encodeURIComponent(selectedRegionId)}&districtId=${encodeURIComponent(id)}`, 'towns'));
  };

  return <div className="grid gap-3 sm:grid-cols-3 sm:col-span-2">
    <label className="text-xs font-bold text-slate-700">Region<select required value={region} onChange={(event) => void changeRegion(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm font-medium"><option value="">Select region</option>{regions.map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}</select></label>
    <label className="text-xs font-bold text-slate-700">District<select required disabled={!selectedRegionId} value={district} onChange={(event) => void changeDistrict(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm font-medium disabled:bg-slate-100"><option value="">Select district</option>{districts.map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}</select></label>
    <label className="text-xs font-bold text-slate-700">Town<select required disabled={!selectedDistrictId} value={isOtherTown ? '__other__' : town} onChange={(event) => { const value = event.target.value; setIsOtherTown(value === '__other__'); if (value !== '__other__') { setOtherTown(''); onChange('town', value); } else onChange('town', ''); }} className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm font-medium disabled:bg-slate-100"><option value="">Select town</option>{towns.map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}<option value="__other__">Town not listed</option></select></label>
    {isOtherTown && <label className="text-xs font-bold text-slate-700 sm:col-span-3">Enter town<input required minLength={2} maxLength={100} value={otherTown} onChange={(event) => { setOtherTown(event.target.value); onChange('town', event.target.value); }} className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm font-medium" /></label>}
  </div>;
}
