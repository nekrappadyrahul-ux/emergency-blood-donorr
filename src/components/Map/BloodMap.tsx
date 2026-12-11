import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { BloodComponent, BloodGroup, Hospital, InventoryItem, PublicDonorPin } from '../../types';

interface BloodMapProps {
  centerLat: number;
  centerLon: number;
  radiusKm: number;
  hospitals: Hospital[];
  inventories: InventoryItem[];
  donors: PublicDonorPin[];
  selectedBloodGroup: BloodGroup;
  selectedComponent: BloodComponent;
  onSelectHospitalForRequest?: (hospitalId: string) => void;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const BloodMap: React.FC<BloodMapProps> = ({
  centerLat,
  centerLon,
  radiusKm,
  hospitals,
  inventories,
  donors,
  selectedBloodGroup,
  selectedComponent,
  onSelectHospitalForRequest,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [centerLat, centerLon],
      zoom: 12,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = layerGroup;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layerGroup = layerGroupRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();

    // Search center marker & radius circle
    const searchCenterIcon = L.divIcon({
      className: 'bloodconnect-center-pin',
      html: `<div style="width:16px;height:16px;border-radius:9999px;background:#0f172a;border:3px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,0.4);"></div>`,
      iconSize: [16, 16],
      iconAnchor: [8, 8],
    });

    L.marker([centerLat, centerLon], { icon: searchCenterIcon })
      .bindPopup('<div style="font-size:12px;font-weight:700;">Search Location Center</div>')
      .addTo(layerGroup);

    L.circle([centerLat, centerLon], {
      radius: radiusKm * 1000,
      color: '#dc2626',
      weight: 1.5,
      opacity: 0.55,
      fillColor: '#dc2626',
      fillOpacity: 0.06,
    }).addTo(layerGroup);

    const boundsPoints: L.LatLngExpression[] = [[centerLat, centerLon]];

    // Exact Hospital / Blood Bank pins
    hospitals.forEach((hospital) => {
      const stock = inventories.find(
        (i) =>
          i.hospitalId === hospital.id &&
          i.bloodGroup === selectedBloodGroup &&
          i.component === selectedComponent
      );
      const units = stock ? stock.units : 0;
      const badgeColor = units >= 5 ? '#059669' : units > 0 ? '#d97706' : '#dc2626';

      const hospIcon = L.divIcon({
        className: 'bloodconnect-hospital-pin',
        html: `<div style="display:flex;align-items:center;gap:4px;padding:3px 8px;border-radius:9999px;background:#7e22ce;color:#fff;font-size:11px;font-weight:800;border:2px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.28);white-space:nowrap;">
          <span>🏥</span>
          <span>${units}u</span>
        </div>`,
        iconSize: [58, 26],
        iconAnchor: [29, 13],
      });

      const marker = L.marker([hospital.latitude, hospital.longitude], { icon: hospIcon });

      const popupEl = document.createElement('div');
      popupEl.style.minWidth = '200px';
      popupEl.innerHTML = `
        <div style="font-family:system-ui,sans-serif;line-height:1.4;">
          <div style="font-size:10px;font-weight:800;color:#7e22ce;text-transform:uppercase;">Verified Blood Center</div>
          <div style="font-size:13px;font-weight:800;color:#0f172a;margin-top:2px;">${escapeHtml(hospital.name)}</div>
          <div style="font-size:11px;color:#475569;margin-top:2px;">${escapeHtml(hospital.address)}</div>
          <div style="margin-top:6px;padding:4px 8px;border-radius:8px;background:#f8fafc;border:1px solid #e2e8f0;font-size:11px;">
            <strong style="color:${badgeColor};">${units} units</strong> of <strong>${escapeHtml(selectedBloodGroup)}</strong> (${escapeHtml(selectedComponent)})
          </div>
          <div style="margin-top:6px;font-size:11px;">
            📞 <a href="tel:${escapeHtml(hospital.phone)}" style="color:#dc2626;font-weight:700;text-decoration:none;">${escapeHtml(hospital.phone)}</a>
          </div>
        </div>
      `;

      if (onSelectHospitalForRequest) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = 'Request from Hospital →';
        btn.style.cssText =
          'margin-top:8px;width:100%;padding:6px 10px;border-radius:8px;background:#dc2626;color:#fff;font-size:11px;font-weight:800;border:none;cursor:pointer;';
        btn.onclick = () => onSelectHospitalForRequest(hospital.id);
        popupEl.appendChild(btn);
      }

      marker.bindPopup(popupEl).addTo(layerGroup);
      boundsPoints.push([hospital.latitude, hospital.longitude]);
    });

    // Privacy-safe approximate Donor pins (500m-1km server-offset, NO phone, first name only)
    donors.forEach((donor) => {
      const donorIcon = L.divIcon({
        className: 'bloodconnect-donor-pin',
        html: `<div style="display:flex;align-items:center;gap:3px;padding:2px 7px;border-radius:9999px;background:#059669;color:#fff;font-size:11px;font-weight:800;border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.25);white-space:nowrap;">
          <span>🩸</span>
          <span>${escapeHtml(donor.bloodGroup)}</span>
        </div>`,
        iconSize: [52, 24],
        iconAnchor: [26, 12],
      });

      const marker = L.marker([donor.approxLatitude, donor.approxLongitude], { icon: donorIcon });

      // Soft privacy radius ring around approximate pin (~750m)
      L.circle([donor.approxLatitude, donor.approxLongitude], {
        radius: 650,
        color: '#059669',
        weight: 1,
        opacity: 0.35,
        fillColor: '#10b981',
        fillOpacity: 0.08,
      }).addTo(layerGroup);

      marker
        .bindPopup(
          `<div style="font-family:system-ui,sans-serif;min-width:190px;line-height:1.4;">
            <div style="font-size:10px;font-weight:800;color:#059669;text-transform:uppercase;">Eligible Donor (Approx. Area)</div>
            <div style="font-size:13px;font-weight:800;color:#0f172a;margin-top:2px;">${escapeHtml(donor.firstName)} • ${escapeHtml(donor.bloodGroup)}</div>
            <div style="font-size:11px;color:#475569;margin-top:2px;">📍 ${escapeHtml(donor.approxArea)} (~${donor.distanceKm} km)</div>
            <div style="font-size:11px;color:#059669;font-weight:700;margin-top:4px;">🟢 Available • ${donor.totalDonations} donations</div>
            <div style="margin-top:6px;padding:4px 6px;border-radius:6px;background:#f1f5f9;font-size:10px;color:#64748b;">
              🔒 Exact address & phone stay hidden until donor accepts an emergency request.
            </div>
          </div>`
        )
        .addTo(layerGroup);

      boundsPoints.push([donor.approxLatitude, donor.approxLongitude]);
    });

    if (boundsPoints.length > 1) {
      map.fitBounds(L.latLngBounds(boundsPoints), { padding: [36, 36], maxZoom: 13 });
    } else {
      map.setView([centerLat, centerLon], 12);
    }
  }, [
    centerLat,
    centerLon,
    radiusKm,
    hospitals,
    inventories,
    donors,
    selectedBloodGroup,
    selectedComponent,
    onSelectHospitalForRequest,
  ]);

  return (
    <div className="rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-sm bg-white dark:bg-slate-900">
      <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-3 font-semibold text-slate-600 dark:text-slate-300">
          <span className="flex items-center gap-1">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-purple-700" />
            Hospitals (Exact)
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-600" />
            Compatible Donors (Approx. 0.5–1 km offset)
          </span>
        </div>
        <span className="text-slate-400">OpenStreetMap • {radiusKm} km radius</span>
      </div>
      <div
        ref={containerRef}
        id="bloodconnect-leaflet-map"
        className="w-full h-[320px] sm:h-[360px] z-0"
      />
    </div>
  );
};
