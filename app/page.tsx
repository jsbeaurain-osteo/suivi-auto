"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type Maintenance = {
  id: string;
  date: string;
  mileage: number;
  type: string;
  garage: string;
  cost: number | null;
  notes: string;
};

type Vehicle = {
  id: string;
  kind: "car" | "motorcycle";
  name: string;
  brand: string;
  model: string;
  registration: string;
  mileage: number;
  maintenances: Maintenance[];
};

const STORAGE_KEY = "garage-perso-data-v1";
const maintenanceTypes = [
  "Vidange",
  "Révision",
  "Pneus",
  "Freinage",
  "Distribution",
  "Batterie",
  "Contrôle technique",
  "Climatisation",
  "Carrosserie",
  "Autre",
];

const emptyVehicle = {
  kind: "car" as "car" | "motorcycle",
  name: "",
  brand: "",
  model: "",
  registration: "",
  mileage: "",
};

const emptyMaintenance = {
  date: new Date().toISOString().slice(0, 10),
  mileage: "",
  type: "Vidange",
  garage: "",
  cost: "",
  notes: "",
};

function uid() {
  return crypto.randomUUID();
}

function euro(value: number) {
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" }).format(value);
}

function km(value: number) {
  return `${new Intl.NumberFormat("fr-FR").format(value)} km`;
}

export default function Home() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showVehicleForm, setShowVehicleForm] = useState(false);
  const [showMaintenanceForm, setShowMaintenanceForm] = useState(false);
  const [showMileageForm, setShowMileageForm] = useState(false);
  const [editingMaintenanceId, setEditingMaintenanceId] = useState<string | null>(null);
  const [vehicleForm, setVehicleForm] = useState(emptyVehicle);
  const [maintenanceForm, setMaintenanceForm] = useState(emptyMaintenance);
  const [mileageForm, setMileageForm] = useState("");
  const [loaded, setLoaded] = useState(false);
  const importRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as Vehicle[];
        const migrated = parsed.map((vehicle) => ({
          ...vehicle,
          kind: vehicle.kind ?? "car",
        }));
        setVehicles(migrated);
        setSelectedId(migrated[0]?.id ?? null);
      } catch {
        localStorage.removeItem(STORAGE_KEY);
      }
    }
    setLoaded(true);
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  }, []);

  useEffect(() => {
    if (loaded) localStorage.setItem(STORAGE_KEY, JSON.stringify(vehicles));
  }, [vehicles, loaded]);

  const selected = useMemo(
    () => vehicles.find((vehicle) => vehicle.id === selectedId) ?? null,
    [vehicles, selectedId]
  );

  const sortedMaintenances = useMemo(
    () => [...(selected?.maintenances ?? [])].sort((a, b) => b.date.localeCompare(a.date)),
    [selected]
  );

  const totalCost = useMemo(
    () => sortedMaintenances.reduce((sum, item) => sum + (item.cost ?? 0), 0),
    [sortedMaintenances]
  );

  function addVehicle(event: React.FormEvent) {
    event.preventDefault();
    if (!vehicleForm.name.trim()) return;
    const vehicle: Vehicle = {
      id: uid(),
      kind: vehicleForm.kind,
      name: vehicleForm.name.trim(),
      brand: vehicleForm.brand.trim(),
      model: vehicleForm.model.trim(),
      registration: vehicleForm.registration.trim().toUpperCase(),
      mileage: Math.max(0, Number(vehicleForm.mileage) || 0),
      maintenances: [],
    };
    setVehicles((current) => [vehicle, ...current]);
    setSelectedId(vehicle.id);
    setVehicleForm(emptyVehicle);
    setShowVehicleForm(false);
  }

  function saveMaintenance(event: React.FormEvent) {
    event.preventDefault();
    if (!selected) return;
    const mileageValue = Math.max(0, Number(maintenanceForm.mileage) || selected.mileage);
    const record: Maintenance = {
      id: editingMaintenanceId ?? uid(),
      date: maintenanceForm.date,
      mileage: mileageValue,
      type: maintenanceForm.type,
      garage: maintenanceForm.garage.trim(),
      cost: maintenanceForm.cost === "" ? null : Math.max(0, Number(maintenanceForm.cost.replace(",", ".")) || 0),
      notes: maintenanceForm.notes.trim(),
    };

    setVehicles((current) =>
      current.map((vehicle) => {
        if (vehicle.id !== selected.id) return vehicle;
        const maintenances = editingMaintenanceId
          ? vehicle.maintenances.map((item) => item.id === editingMaintenanceId ? record : item)
          : [record, ...vehicle.maintenances];
        return {
          ...vehicle,
          mileage: Math.max(vehicle.mileage, mileageValue),
          maintenances,
        };
      })
    );
    closeMaintenanceForm();
  }

  function openNewMaintenance() {
    if (!selected) return;
    setEditingMaintenanceId(null);
    setMaintenanceForm({ ...emptyMaintenance, mileage: String(selected.mileage) });
    setShowMaintenanceForm(true);
  }

  function openEditMaintenance(item: Maintenance) {
    setEditingMaintenanceId(item.id);
    setMaintenanceForm({
      date: item.date,
      mileage: String(item.mileage),
      type: item.type,
      garage: item.garage,
      cost: item.cost === null ? "" : String(item.cost).replace(".", ","),
      notes: item.notes,
    });
    setShowMaintenanceForm(true);
  }

  function closeMaintenanceForm() {
    setShowMaintenanceForm(false);
    setEditingMaintenanceId(null);
    setMaintenanceForm(emptyMaintenance);
  }

  function updateMileage(event: React.FormEvent) {
    event.preventDefault();
    if (!selected) return;
    const value = Math.max(0, Number(mileageForm) || 0);
    setVehicles((current) =>
      current.map((vehicle) =>
        vehicle.id === selected.id ? { ...vehicle, mileage: value } : vehicle
      )
    );
    setShowMileageForm(false);
  }

  function deleteVehicle(id: string) {
    if (!confirm("Supprimer ce véhicule et tout son historique ?")) return;
    const next = vehicles.filter((vehicle) => vehicle.id !== id);
    setVehicles(next);
    setSelectedId(next[0]?.id ?? null);
  }

  function deleteMaintenance(id: string) {
    if (!selected || !confirm("Supprimer cette intervention ?")) return;
    setVehicles((current) =>
      current.map((vehicle) =>
        vehicle.id === selected.id
          ? { ...vehicle, maintenances: vehicle.maintenances.filter((item) => item.id !== id) }
          : vehicle
      )
    );
  }

  function exportData() {
    const blob = new Blob([JSON.stringify(vehicles, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `garage-perso-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function importData(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result)) as Vehicle[];
        setVehicles(data);
        setSelectedId(data[0]?.id ?? null);
      } catch {
        alert("Fichier de sauvegarde invalide.");
      }
    };
    reader.readAsText(file);
  }

  if (!loaded) return <main className="center">Chargement…</main>;

  return (
    <main className="shell">
      <header className="hero">
        <div>
          <span className="eyebrow">Carnet d’entretien numérique</span>
          <h1>Garage Perso</h1>
          <p>Suivez simplement les kilomètres, interventions et dépenses de tous vos véhicules.</p>
        </div>
        <div className="heroActions">
          <button className="secondary" onClick={exportData} disabled={!vehicles.length}>Exporter</button>
          <button className="secondary" onClick={() => importRef.current?.click()}>Importer</button>
          <input ref={importRef} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && importData(e.target.files[0])} />
          <button className="primary" onClick={() => setShowVehicleForm(true)}>+ Ajouter un véhicule</button>
        </div>
      </header>

      <section className="layout">
        <aside className="sidebar card">
          <div className="sectionTitle"><h2>Mes véhicules</h2><span>{vehicles.length}</span></div>
          {vehicles.length === 0 ? (
            <div className="empty compact"><div className="emptyIcon">🚘</div><p>Aucun véhicule enregistré.</p></div>
          ) : (
            <div className="vehicleList">
              {vehicles.map((vehicle) => (
                <button key={vehicle.id} className={`vehicleItem ${selectedId === vehicle.id ? "active" : ""}`} onClick={() => setSelectedId(vehicle.id)}>
                  <div className="vehicleIcon">{vehicle.kind === "motorcycle" ? "🏍️" : "🚗"}</div>
                  <div><strong>{vehicle.name}</strong><small>{[vehicle.brand, vehicle.model].filter(Boolean).join(" ") || (vehicle.kind === "motorcycle" ? "Moto" : "Voiture")}</small><small>{km(vehicle.mileage)}</small></div>
                </button>
              ))}
            </div>
          )}
        </aside>

        <section className="content">
          {!selected ? (
            <div className="card empty"><div className="emptyIcon">🔧</div><h2>Commencez par ajouter un véhicule</h2><p>Vous pourrez ensuite enregistrer chaque entretien et suivre les coûts.</p><button className="primary" onClick={() => setShowVehicleForm(true)}>Ajouter mon premier véhicule</button></div>
          ) : (
            <>
              <div className="card vehicleHeader">
                <div>
                  <span className="badge">{selected.kind === "motorcycle" ? "🏍️ Moto" : "🚗 Voiture"} • {selected.registration || "Sans immatriculation"}</span>
                  <h2>{selected.name}</h2>
                  <p>{[selected.brand, selected.model].filter(Boolean).join(" ") || "Véhicule"}</p>
                </div>
                <div className="vehicleHeaderActions">
                  <button className="dangerText" onClick={() => deleteVehicle(selected.id)}>Supprimer</button>
                  <button className="secondary" onClick={() => { setMileageForm(String(selected.mileage)); setShowMileageForm(true); }}>Modifier le kilométrage</button>
                  <button className="primary" onClick={openNewMaintenance}>+ Ajouter un entretien</button>
                </div>
              </div>

              <div className="stats">
                <div className="card stat"><span>Kilométrage actuel</span><strong>{km(selected.mileage)}</strong></div>
                <div className="card stat"><span>Interventions</span><strong>{sortedMaintenances.length}</strong></div>
                <div className="card stat"><span>Dépenses enregistrées</span><strong>{euro(totalCost)}</strong></div>
              </div>

              <div className="card history">
                <div className="sectionTitle"><h2>Historique d’entretien</h2><span>{sortedMaintenances.length}</span></div>
                {sortedMaintenances.length === 0 ? (
                  <div className="empty compact"><div className="emptyIcon">🧰</div><p>Aucune intervention enregistrée pour ce véhicule.</p></div>
                ) : (
                  <div className="timeline">
                    {sortedMaintenances.map((item) => (
                      <article className="maintenance" key={item.id}>
                        <div className="dateBox"><strong>{new Date(item.date + "T12:00:00").toLocaleDateString("fr-FR", { day: "2-digit" })}</strong><span>{new Date(item.date + "T12:00:00").toLocaleDateString("fr-FR", { month: "short", year: "numeric" })}</span></div>
                        <div className="maintenanceBody"><div className="maintenanceTop"><div><h3>{item.type}</h3><p>{km(item.mileage)}{item.garage ? ` • ${item.garage}` : ""}</p></div><div className="cost">{item.cost !== null ? euro(item.cost) : "—"}</div></div>{item.notes && <p className="notes">{item.notes}</p>}</div>
                        <div className="rowActions">
                          <button className="iconButton editButton" aria-label="Modifier" title="Modifier" onClick={() => openEditMaintenance(item)}>✎</button>
                          <button className="iconButton" aria-label="Supprimer" title="Supprimer" onClick={() => deleteMaintenance(item.id)}>×</button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </section>
      </section>

      {showVehicleForm && (
        <div className="modalBackdrop" onMouseDown={() => setShowVehicleForm(false)}>
          <div className="modal" onMouseDown={(e) => e.stopPropagation()}>
            <div className="modalHeader"><h2>Nouveau véhicule</h2><button className="iconButton" onClick={() => setShowVehicleForm(false)}>×</button></div>
            <form onSubmit={addVehicle} className="formGrid">
              <label>Type de véhicule<select value={vehicleForm.kind} onChange={(e) => setVehicleForm({ ...vehicleForm, kind: e.target.value as "car" | "motorcycle" })}><option value="car">🚗 Voiture</option><option value="motorcycle">🏍️ Moto</option></select></label>
              <label>Nom du véhicule<input autoFocus required placeholder="Ex. Voiture familiale" value={vehicleForm.name} onChange={(e) => setVehicleForm({ ...vehicleForm, name: e.target.value })} /></label>
              <label>Marque<input placeholder="Peugeot" value={vehicleForm.brand} onChange={(e) => setVehicleForm({ ...vehicleForm, brand: e.target.value })} /></label>
              <label>Modèle<input placeholder="3008" value={vehicleForm.model} onChange={(e) => setVehicleForm({ ...vehicleForm, model: e.target.value })} /></label>
              <label>Immatriculation<input placeholder="AB-123-CD" value={vehicleForm.registration} onChange={(e) => setVehicleForm({ ...vehicleForm, registration: e.target.value })} /></label>
              <label>Kilométrage<input inputMode="numeric" type="number" min="0" placeholder="85000" value={vehicleForm.mileage} onChange={(e) => setVehicleForm({ ...vehicleForm, mileage: e.target.value })} /></label>
              <div className="formActions full"><button type="button" className="secondary" onClick={() => setShowVehicleForm(false)}>Annuler</button><button className="primary">Enregistrer</button></div>
            </form>
          </div>
        </div>
      )}

      {showMileageForm && selected && (
        <div className="modalBackdrop" onMouseDown={() => setShowMileageForm(false)}>
          <div className="modal smallModal" onMouseDown={(e) => e.stopPropagation()}>
            <div className="modalHeader"><div><h2>Mettre à jour le kilométrage</h2><p>{selected.name}</p></div><button className="iconButton" onClick={() => setShowMileageForm(false)}>×</button></div>
            <form onSubmit={updateMileage} className="formGrid">
              <label className="full">Kilométrage actuel<input autoFocus inputMode="numeric" type="number" min="0" required value={mileageForm} onChange={(e) => setMileageForm(e.target.value)} /></label>
              <p className="formHint full">Cette mise à jour ne crée pas d’entretien et ne modifie pas l’historique déjà enregistré.</p>
              <div className="formActions full"><button type="button" className="secondary" onClick={() => setShowMileageForm(false)}>Annuler</button><button className="primary">Mettre à jour</button></div>
            </form>
          </div>
        </div>
      )}

      {showMaintenanceForm && selected && (
        <div className="modalBackdrop" onMouseDown={closeMaintenanceForm}>
          <div className="modal" onMouseDown={(e) => e.stopPropagation()}>
            <div className="modalHeader"><div><h2>{editingMaintenanceId ? "Modifier l’entretien" : "Nouvel entretien"}</h2><p>{selected.name}</p></div><button className="iconButton" onClick={closeMaintenanceForm}>×</button></div>
            <form onSubmit={saveMaintenance} className="formGrid">
              <label>Date<input type="date" required value={maintenanceForm.date} onChange={(e) => setMaintenanceForm({ ...maintenanceForm, date: e.target.value })} /></label>
              <label>Kilométrage<input inputMode="numeric" type="number" min="0" required value={maintenanceForm.mileage} onChange={(e) => setMaintenanceForm({ ...maintenanceForm, mileage: e.target.value })} /></label>
              <label>Type d’intervention<select value={maintenanceForm.type} onChange={(e) => setMaintenanceForm({ ...maintenanceForm, type: e.target.value })}>{maintenanceTypes.map((type) => <option key={type}>{type}</option>)}</select></label>
              <label>Garage / intervenant<input placeholder="Nom du garage" value={maintenanceForm.garage} onChange={(e) => setMaintenanceForm({ ...maintenanceForm, garage: e.target.value })} /></label>
              <label>Coût (€)<input inputMode="decimal" placeholder="149,90" value={maintenanceForm.cost} onChange={(e) => setMaintenanceForm({ ...maintenanceForm, cost: e.target.value })} /></label>
              <label className="full">Notes<textarea rows={4} placeholder="Pièces remplacées, référence de facture…" value={maintenanceForm.notes} onChange={(e) => setMaintenanceForm({ ...maintenanceForm, notes: e.target.value })} /></label>
              <div className="formActions full"><button type="button" className="secondary" onClick={closeMaintenanceForm}>Annuler</button><button className="primary">{editingMaintenanceId ? "Enregistrer les modifications" : "Ajouter l’entretien"}</button></div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
