import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ChevronDown, ChevronUp, Crosshair, Filter, Navigation } from 'lucide-react';
import { useBloodConnect } from '../../context/BloodConnectContext';
import { ALL_BLOOD_GROUPS, formatRelativeTime, maskPhone } from '../../data/compatibility';
import { KARNATAKA_DEFAULT_CENTER, calculateDistanceKm } from '../../data/locations';
import { BloodGroup, BloodRequest, DonorProfile, Hospital, LiveEvent, UserRole } from '../../types';

interface BloodMapProps {
  mode: UserRole;
  onRequestFromHospital?: (hospitalId: string, bloodGroup?: BloodGroup) => void;
  onAcceptRequest?: (request: BloodRequest) => void;
}

type MarkerTypeFilter = 'donors' | 'live' | 'hospitals' | 'requests';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const BloodMap: React.FC<BloodMapProps> = ({
  mode,
  onRequestFromHospital,
  onAcceptRequest,
}) => {
  const {
    hospitals,
    inventories,
    donors,
    requests,
    liveEvents,
    currentUser,
    currentHospital,
    setActiveTrackingRequestId,
    setActiveTab,
    darkMode,
  } = useBloodConnect();

  const [bloodFilter, setBloodFilter] = useState<'ALL' | BloodGroup>('ALL');
  const [visibleTypes, setVisibleTypes] = useState<Record<MarkerTypeFilter, boolean>>(() => ({
    donors: mode !== 'donor',
    live: true,
    hospitals: true,
    requests: mode !== 'patient',
  }));
  const [sheetExpanded, setSheetExpanded] = useState(false);

  const centerLat =
    mode === 'hospital'
      ? currentHospital.latitude
      : currentUser?.latitude ?? KARNATAKA_DEFAULT_CENTER.latitude;
  const centerLng =
    mode === 'hospital'
      ? currentHospital.longitude
      : currentUser?.longitude ?? KARNATAKA_DEFAULT_CENTER.longitude;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const toggleType = (t: MarkerTypeFilter) => {
    setVisibleTypes((prev) => ({ ...prev, [t]: !prev[t] }));
  };

  const filteredDonors = useMemo(
    () =>
      donors.filter(
        (d) => d.available && (bloodFilter === 'ALL' || d.bloodGroup === bloodFilter)
      ),
    [donors, bloodFilter]
  );

  const filteredRequests = useMemo(
    () =>
      requests.filter(
        (r) =>
          r.status !== 'completed' &&
          r.status !== 'cancelled' &&
          (mode !== 'hospital' || r.hospitalId === currentHospital.id) &&
          (bloodFilter === 'ALL' || r.bloodGroup === bloodFilter)
      ),
    [bloodFilter, currentHospital.id, mode, requests]
  );

  const liveDonations = useMemo(
    () =>
      liveEvents.filter(
        (e) =>
          e.type === 'donating_now' &&
          (bloodFilter === 'ALL' || e.bloodGroup === bloodFilter)
      ),
    [liveEvents, bloodFilter]
  );

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      center: [centerLat, centerLng],
      zoom: mode === 'hospital' ? 11 : 8,
      zoomControl: true,
    });
    const tileUrl = darkMode
      ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
      : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
    const tile = L.tileLayer(tileUrl, {
      attribution: darkMode ? '&copy; CARTO &copy; OpenStreetMap' : '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    tileLayerRef.current = tile;
    layerGroupRef.current = group;

    window.setTimeout(() => map.invalidateSize(), 150);

    return () => {
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Swap light/dark map tiles dynamically
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    const tileUrl = darkMode
      ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
      : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
    tileLayerRef.current = L.tileLayer(tileUrl, {
      attribution: darkMode ? '&copy; CARTO &copy; OpenStreetMap' : '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);
  }, [darkMode]);

  // Render markers + flowing blood-cell particles
  useEffect(() => {
    const map = mapRef.current;
    const layerGroup = layerGroupRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();
    let animFrame = 0;

    const userPin = L.divIcon({
      className: 'bc-center-marker',
      html: `<div style="width:16px;height:16px;border-radius:9999px;background:#0f172a;border:3px solid #ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.4);"></div>`,
      iconSize: [16, 16],
      iconAnchor: [8, 8],
    });
    L.marker([centerLat, centerLng], { icon: userPin })
      .bindPopup(
        `<div style="font-size:12px;font-weight:700;">${
          mode === 'hospital' ? escapeHtml(currentHospital.name) : 'Your Location'
        }</div>`
      )
      .addTo(layerGroup);

    // 1. Available Donors
    if (visibleTypes.donors) {
      filteredDonors.forEach((donor: DonorProfile) => {
        const dist = calculateDistanceKm(centerLat, centerLng, donor.latitude, donor.longitude);
        const icon = L.divIcon({
          className: 'bc-donor-marker',
          html: `<div style="padding:3px 7px;border-radius:9999px;background:#059669;color:#fff;font-size:10px;font-weight:800;border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.28);white-space:nowrap;">🩸 ${escapeHtml(donor.bloodGroup)}</div>`,
          iconSize: [52, 24],
          iconAnchor: [26, 12],
        });
        const popupEl = document.createElement('div');
        popupEl.style.minWidth = '185px';
        popupEl.innerHTML = `
          <div style="font-weight:800;font-size:13px;color:#0f172a;">${escapeHtml(donor.name)}</div>
          <div style="font-size:11px;color:#475569;margin-top:2px;">Group: <strong>${escapeHtml(donor.bloodGroup)}</strong> • ${dist} km</div>
          <div style="font-size:11px;color:#64748b;">${escapeHtml(donor.city)} • ${escapeHtml(maskPhone(donor.phone))}</div>
        `;
        if (mode === 'patient' && onRequestFromHospital) {
          const btn = document.createElement('button');
          btn.textContent = 'Request Blood';
          btn.style.cssText =
            'margin-top:8px;width:100%;padding:6px 10px;border-radius:8px;background:#8A0303;color:#fff;font-size:11px;font-weight:700;border:none;cursor:pointer;';
          btn.onclick = () => onRequestFromHospital(hospitals[0]?.id ?? 'hosp-1', donor.bloodGroup);
          popupEl.appendChild(btn);
        }
        L.marker([donor.latitude, donor.longitude], { icon }).bindPopup(popupEl).addTo(layerGroup);
      });
    }

    // 2. Live "Donating Now" (Red pulsing ripple)
    if (visibleTypes.live) {
      liveDonations.forEach((evt: LiveEvent) => {
        const icon = L.divIcon({
          className: 'bc-live-marker',
          html: `<div class="bc-live-ripple" style="width:22px;height:22px;border-radius:9999px;background:#8A0303;border:2.5px solid #fff;display:flex;align-items:center;justify-content:center;color:#fff;font-size:10px;font-weight:900;box-shadow:0 3px 12px rgba(138,3,3,0.6);">●</div>`,
          iconSize: [22, 22],
          iconAnchor: [11, 11],
        });
        L.marker([evt.latitude, evt.longitude], { icon })
          .bindPopup(
            `<div style="min-width:190px;">
              <div style="font-size:10px;font-weight:800;color:#8A0303;text-transform:uppercase;">Live Donation Now</div>
              <div style="font-size:13px;font-weight:800;color:#0f172a;margin-top:2px;">${escapeHtml(evt.title)}</div>
              <div style="font-size:11px;color:#475569;margin-top:2px;">${escapeHtml(evt.description)}</div>
              <div style="font-size:10px;color:#94a3b8;margin-top:4px;">${escapeHtml(formatRelativeTime(evt.createdAt))}</div>
            </div>`
          )
          .addTo(layerGroup);
      });
    }

    // 3. Hospitals with live stock popup
    if (visibleTypes.hospitals) {
      hospitals.forEach((hosp: Hospital) => {
        const stockBadges = ALL_BLOOD_GROUPS.map((g) => {
          const item = inventories.find((i) => i.hospitalId === hosp.id && i.bloodGroup === g);
          const u = item?.units ?? 0;
          const color = u === 0 ? '#8A0303' : u <= 2 ? '#d97706' : '#059669';
          return `<span style="display:inline-flex;align-items:center;gap:3px;padding:2px 5px;border-radius:6px;background:#f8fafc;border:1px solid #e2e8f0;font-size:10px;font-weight:700;color:${color};">${g}: ${u}</span>`;
        }).join(' ');

        const icon = L.divIcon({
          className: 'bc-hospital-marker',
          html: `<div style="display:flex;align-items:center;gap:4px;padding:4px 8px;border-radius:10px;background:#0284c7;color:#fff;font-size:11px;font-weight:800;border:2px solid #fff;box-shadow:0 3px 10px rgba(2,132,199,0.4);white-space:nowrap;">🏥 ${escapeHtml(hosp.city)}</div>`,
          iconSize: [92, 26],
          iconAnchor: [46, 13],
        });

        const popupEl = document.createElement('div');
        popupEl.style.minWidth = '230px';
        popupEl.innerHTML = `
          <div style="font-weight:800;font-size:13px;color:#0f172a;">${escapeHtml(hosp.name)}</div>
          <div style="font-size:11px;color:#64748b;margin-top:2px;">${escapeHtml(hosp.address)}</div>
          <div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:4px;">${stockBadges}</div>
        `;
        if (mode === 'patient' && onRequestFromHospital) {
          const btn = document.createElement('button');
          btn.textContent = 'Request From Hospital';
          btn.style.cssText =
            'margin-top:8px;width:100%;padding:7px 10px;border-radius:8px;background:#8A0303;color:#fff;font-size:11px;font-weight:700;border:none;cursor:pointer;';
          btn.onclick = () =>
            onRequestFromHospital(hosp.id, bloodFilter === 'ALL' ? undefined : bloodFilter);
          popupEl.appendChild(btn);
        }
        L.marker([hosp.latitude, hosp.longitude], { icon }).bindPopup(popupEl).addTo(layerGroup);
      });
    }

    // 4. Blood Requests
    if (visibleTypes.requests) {
      filteredRequests.forEach((req: BloodRequest) => {
        const isCritical = req.urgency === 'Critical';
        const bg = isCritical ? '#8A0303' : '#ea580c';
        const icon = L.divIcon({
          className: 'bc-req-marker',
          html: `<div style="padding:4px 8px;border-radius:9999px;background:${bg};color:#fff;font-size:10px;font-weight:900;border:2px solid #fff;box-shadow:0 2px 10px rgba(0,0,0,0.35);white-space:nowrap;">SOS ${escapeHtml(req.bloodGroup)}</div>`,
          iconSize: [64, 24],
          iconAnchor: [32, 12],
        });

        const popupEl = document.createElement('div');
        popupEl.style.minWidth = '200px';
        popupEl.innerHTML = `
          <div style="font-size:10px;font-weight:800;color:${bg};text-transform:uppercase;">${escapeHtml(req.urgency)} • ${escapeHtml(req.requestIdDisplay)}</div>
          <div style="font-size:13px;font-weight:800;color:#0f172a;margin-top:2px;">${req.units}u ${escapeHtml(req.bloodGroup)} Needed</div>
          <div style="font-size:11px;color:#475569;">${escapeHtml(req.hospitalName)}</div>
          <div style="font-size:10px;color:#94a3b8;margin-top:2px;">${escapeHtml(formatRelativeTime(req.createdAt))}</div>
        `;
        if (mode === 'donor' && req.status === 'requested' && onAcceptRequest) {
          const btn = document.createElement('button');
          btn.textContent = "I'll Donate";
          btn.style.cssText =
            'margin-top:8px;width:100%;padding:7px 10px;border-radius:8px;background:#059669;color:#fff;font-size:11px;font-weight:700;border:none;cursor:pointer;';
          btn.onclick = () => onAcceptRequest(req);
          popupEl.appendChild(btn);
        } else {
          const btn = document.createElement('button');
          btn.textContent = 'Track Request';
          btn.style.cssText =
            'margin-top:8px;width:100%;padding:6px 10px;border-radius:8px;background:#0f172a;color:#fff;font-size:11px;font-weight:700;border:none;cursor:pointer;';
          btn.onclick = () => {
            setActiveTrackingRequestId(req.id);
            setActiveTab('activity');
          };
          popupEl.appendChild(btn);
        }
        L.marker([req.latitude, req.longitude], { icon }).bindPopup(popupEl).addTo(layerGroup);
      });
    }

    // 5. Connecting Animation with Moving Blood-Cell Particles (Donor -> Hospital -> Patient)
    const particleTracks: Array<{
      pts: Array<[number, number]>;
      dot: L.CircleMarker;
    }> = [];

    requests
      .filter(
        (r) =>
          (r.status === 'request_approved' || r.status === 'on_the_way') &&
          r.matchedDonorLat &&
          r.matchedDonorLng
      )
      .forEach((req) => {
        const hosp = hospitals.find((h) => h.id === req.hospitalId);
        if (!hosp || !req.matchedDonorLat || !req.matchedDonorLng) return;
        const pts: Array<[number, number]> = [
          [req.matchedDonorLat, req.matchedDonorLng],
          [hosp.latitude, hosp.longitude],
          [req.latitude, req.longitude],
        ];
        L.polyline(pts, {
          color: '#A4161A',
          weight: 3.5,
          opacity: 0.9,
          className: 'bc-flowing-line',
        })
          .bindTooltip(`${req.matchedDonorName} → ${hosp.name} → ${req.patientName}`, {
            sticky: true,
          })
          .addTo(layerGroup);

        const dot = L.circleMarker(pts[0], {
          radius: 5.5,
          color: '#ffffff',
          weight: 1.5,
          fillColor: '#A4161A',
          fillOpacity: 1,
        }).addTo(layerGroup);

        particleTracks.push({ pts, dot });
      });

    const prefersReduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    if (particleTracks.length > 0 && !prefersReduced) {
      const start = performance.now();
      const step = (now: number) => {
        const t = ((now - start) % 2800) / 2800; // 2.8s loop
        particleTracks.forEach(({ pts, dot }) => {
          if (t < 0.5) {
            const p = t * 2;
            const lat = pts[0][0] + (pts[1][0] - pts[0][0]) * p;
            const lng = pts[0][1] + (pts[1][1] - pts[0][1]) * p;
            dot.setLatLng([lat, lng]);
          } else {
            const p = (t - 0.5) * 2;
            const lat = pts[1][0] + (pts[2][0] - pts[1][0]) * p;
            const lng = pts[1][1] + (pts[2][1] - pts[1][1]) * p;
            dot.setLatLng([lat, lng]);
          }
        });
        animFrame = requestAnimationFrame(step);
      };
      animFrame = requestAnimationFrame(step);
    }

    return () => {
      if (animFrame) cancelAnimationFrame(animFrame);
    };
  }, [
    bloodFilter,
    centerLat,
    centerLng,
    currentHospital.name,
    filteredDonors,
    filteredRequests,
    hospitals,
    inventories,
    liveDonations,
    mode,
    onAcceptRequest,
    onRequestFromHospital,
    requests,
    setActiveTab,
    setActiveTrackingRequestId,
    visibleTypes,
  ]);

  const handleRecenter = () => {
    mapRef.current?.setView([centerLat, centerLng], mode === 'hospital' ? 11 : 9, {
      animate: true,
    });
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-white dark:bg-[#0F0F0F] border border-slate-200 dark:border-[#2A0A0D] p-3.5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-slate-500 dark:text-[#9A9A9A] flex items-center gap-1 mr-1">
            <Filter className="w-3.5 h-3.5" />
            Markers:
          </span>
          {(
            [
              { id: 'donors', label: 'Donors', dot: 'bg-emerald-600' },
              { id: 'live', label: 'Donating Now', dot: 'bg-[#8A0303] animate-pulse' },
              { id: 'hospitals', label: 'Hospitals', dot: 'bg-sky-600' },
              { id: 'requests', label: 'Requests', dot: 'bg-orange-600' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => toggleType(item.id)}
              className={`min-h-[36px] px-3 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition cursor-pointer ${
                visibleTypes[item.id]
                  ? 'bg-[#8A0303] text-white border-[#8A0303]'
                  : 'bg-slate-50 dark:bg-[#140708] text-slate-500 dark:text-[#9A9A9A] border-slate-200 dark:border-[#2A0A0D]'
              }`}
            >
              <span className={`w-2.5 h-2.5 rounded-full ${item.dot}`} />
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Filter blood group on map"
            value={bloodFilter}
            onChange={(e) => setBloodFilter(e.target.value as 'ALL' | BloodGroup)}
            className="min-h-[38px] rounded-xl border border-slate-300 dark:border-[#2A0A0D] bg-white dark:bg-[#140708] px-3 text-xs font-bold outline-none"
          >
            <option value="ALL">All Blood Groups</option>
            {ALL_BLOOD_GROUPS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleRecenter}
            className="min-h-[38px] px-3 rounded-xl border border-slate-300 dark:border-[#2A0A0D] hover:bg-slate-100 dark:hover:bg-[#140708] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Crosshair className="w-3.5 h-3.5 text-[#8A0303] dark:text-[#A4161A]" />
            Center
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 relative">
        <div className="lg:col-span-8 rounded-2xl overflow-hidden border border-slate-200 dark:border-[#2A0A0D] shadow-sm relative h-[62vh] lg:h-[640px] bg-slate-200 dark:bg-[#0F0F0F]">
          <div ref={containerRef} className="w-full h-full z-10" />
          <div className="absolute bottom-3 left-3 z-20 rounded-xl bg-white/95 dark:bg-black/90 backdrop-blur-xs border border-slate-200 dark:border-[#2A0A0D] px-3 py-1.5 text-[11px] font-semibold shadow-md flex items-center gap-2">
            <span className="inline-block w-5 border-t-2 border-dashed border-[#A4161A]" />
            <span>Flowing blood-cell line: Donor → Hospital → Patient</span>
          </div>
        </div>

        <div
          className={`lg:col-span-4 rounded-2xl bg-white dark:bg-[#0F0F0F] border border-slate-200 dark:border-[#2A0A0D] shadow-sm flex flex-col overflow-hidden ${
            sheetExpanded ? 'max-h-[460px]' : 'max-h-[220px] lg:max-h-[640px]'
          }`}
        >
          <button
            type="button"
            onClick={() => setSheetExpanded((v) => !v)}
            className="lg:hidden w-full px-4 py-3 border-b border-slate-100 dark:border-[#2A0A0D] flex items-center justify-between text-xs font-extrabold cursor-pointer"
          >
            <span>
              Nearby Network ({liveDonations.length} live • {filteredRequests.length} requests •{' '}
              {hospitals.length} hospitals)
            </span>
            {sheetExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
          </button>
          <div className="hidden lg:flex px-4 py-3.5 border-b border-slate-100 dark:border-[#2A0A0D] items-center justify-between">
            <h3 className="text-sm font-black">Live Network Feed</h3>
            <span className="text-[11px] font-bold text-[#8A0303] dark:text-[#A4161A]">
              {liveDonations.length} donating now
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
            {liveDonations.map((evt) => (
              <div
                key={evt.id}
                onClick={() => mapRef.current?.setView([evt.latitude, evt.longitude], 12)}
                className="rounded-xl border border-rose-200 dark:border-[#8A0303] bg-rose-50/50 dark:bg-[#140708] p-3 cursor-pointer transition"
              >
                <div className="flex items-center justify-between text-[11px] font-bold text-[#8A0303] dark:text-[#A4161A]">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#8A0303] animate-ping" />
                    DONATING NOW
                  </span>
                  <span>{formatRelativeTime(evt.createdAt)}</span>
                </div>
                <p className="text-xs font-extrabold mt-1">{evt.title}</p>
                <p className="text-[11px] text-slate-500 dark:text-[#9A9A9A]">{evt.description}</p>
              </div>
            ))}

            {filteredRequests.map((req) => (
              <div
                key={req.id}
                onClick={() => mapRef.current?.setView([req.latitude, req.longitude], 12)}
                className="rounded-xl border border-slate-200 dark:border-[#2A0A0D] p-3 cursor-pointer hover:bg-slate-50 dark:hover:bg-[#140708] transition"
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                      req.urgency === 'Critical'
                        ? 'bg-rose-100 text-[#8A0303] dark:bg-[#4A0006] dark:text-rose-200'
                        : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                    }`}
                  >
                    {req.urgency} • {req.bloodGroup}
                  </span>
                  <span className="text-[11px] text-slate-400">{req.city}</span>
                </div>
                <p className="text-xs font-bold mt-1.5">
                  {req.units}u {req.bloodGroup} at {req.hospitalName}
                </p>
                <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 dark:text-[#9A9A9A]">
                  <span className="flex items-center gap-1">
                    <Navigation className="w-3 h-3" />
                    {req.distanceKm} km
                  </span>
                  {mode === 'donor' && req.status === 'requested' && onAcceptRequest && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onAcceptRequest(req);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer"
                    >
                      I&apos;ll Donate
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
