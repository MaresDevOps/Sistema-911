import { UnitPresenceBadge } from '../components/common/UnitPresenceBadge';
import { isUnitOnline } from '../services/mapVisibility';
import { usePresenceClock } from '../services/usePresenceClock';
import { useConfirmation } from '../context/ConfirmationContext';
import { useAuth } from '../context/AuthContext';
import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate, useSearchParams } from 'react-router-dom';
import { 
  Edit, Trash2, Truck, 
  Search, 
  PlusCircle, 
  Eye, 
  MapPin, 
  ShieldAlert, 
  Activity, 
  Radio 
} from 'lucide-react';
import { useCAD } from '../context/CADContext';
import { UnitStatusBadge } from '../components/common/StatusBadges';
import type { UnitType, UnitStatus, Unit } from '../types/cad.types';

export const UnitsPage: React.FC = () => {
  const confirmAction = useConfirmation();
  const { units, updateUnitStatus, createUnit, updateUnit, deleteUnit } = useCAD();
  const navigate = useNavigate();
  const [params,setParams] = useSearchParams();
  const { user } = useAuth();
  const canManage = ['ADMIN','SUPERVISOR'].includes(user?.role || '');
  const [editing,setEditing] = useState<string | null>(null);
  const [saving,setSaving] = useState(false);
  const [newPersonal,setNewPersonal] = useState('');
  const [newLat,setNewLat] = useState('');
  const [newLon,setNewLon] = useState('');
  const openForm = (unit?: Unit) => {
    setEditing(unit?.id || null);setNewCode(unit?.codigo || '');setNewType(unit?.tipo || 'POLICIA');
    setNewVehicle(unit?.vehiculo || '');setNewPlaca(unit?.placa || '');setNewPersonal(unit?.personal.join(', ') || '');
    setNewLat(unit?.latitud == null ? '' : String(unit.latitud));setNewLon(unit?.longitud == null ? '' : String(unit.longitud));setShowAddModal(true);
  };
  const remove = async (unit: Unit) => {if(await confirmAction({title:'Retirar unidad',message:`${unit.codigo} se retirará del catálogo. Su historial se conservará.`,confirmLabel:'Retirar unidad',tone:'danger'})) await deleteUnit(unit.id);};

  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<string>('TODOS');
  const [filterStatus, setFilterStatus] = useState<string>('TODOS');
  const [onlyOnline, setOnlyOnline] = useState(false);
  const now = usePresenceClock();
  const onlineCount = units.filter(unit => isUnitOnline(unit, now)).length;
  const [showAddModal, setShowAddModal] = useState(false);

  // Formulario de nueva unidad
  const [newCode, setNewCode] = useState('');
  const [newType, setNewType] = useState<UnitType>('POLICIA');
  const [newVehicle, setNewVehicle] = useState('');
  const [newPlaca, setNewPlaca] = useState('');

  useEffect(() => {
    const id=params.get('edit');const unit=units.find(item=>item.id===id);
    if(unit && canManage) {openForm(unit);setParams({}, {replace:true});}
  },[params,units,canManage]);

  const filteredUnits = units.filter(u => {
    const matchesSearch = 
      u.codigo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.vehiculo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.personal.some(p => p.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesType = filterType === 'TODOS' || u.tipo === filterType;
    const matchesStatus = filterStatus === 'TODOS' || u.estado === filterStatus;

    return matchesSearch && matchesType && matchesStatus && (!onlyOnline || isUnitOnline(u, now));
  });

  const handleCreateUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCode || !newVehicle) return;

    if(saving)return;
    setSaving(true);
    const data = { codigo:newCode.toUpperCase(),tipo:newType,vehiculo:newVehicle,placa:newPlaca,
      personal:newPersonal.split(',').map(value=>value.trim()).filter(Boolean),
      latitud:newLat===''?null:Number(newLat),longitud:newLon===''?null:Number(newLon) };
    let saved;
    try {saved=editing?await updateUnit(editing,data):await createUnit(data);}finally{setSaving(false);}
    if(!saved)return;
    setShowAddModal(false);
    setNewCode('');
    setNewVehicle('');
    setNewPlaca('');
  };

  return (
    <div className="space-y-6">
      {/* Header y Acciones */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
        <div>
          <h1 className="font-mono text-xl md:text-2xl font-black text-white tracking-wide flex items-center gap-2.5">
            <Truck className="w-6 h-6 text-purple-400" />
            <span>UNIDADES Y RECURSOS EN CAMPO</span>
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Patrullas, ambulancias de urgencias médicas, bomberos y cuadrillas de protección civil
          </p>
        </div>

        <div className="flex items-center gap-3">
          {canManage && <button
            onClick={() => openForm()}
            className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-mono text-xs font-bold flex items-center gap-2 shadow-lg shadow-purple-950/40 transition-all"
          >
            <PlusCircle className="w-4 h-4" />
            <span>AGREGAR UNIDAD</span>
          </button>}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900 p-4 text-xs">
        <div><strong className="text-emerald-300">{onlineCount} en línea</strong><span className="ml-3 text-slate-400">{units.length - onlineCount} sin conexión · {units.length} registradas</span><p className="mt-1 text-slate-500">Conexión: actividad autenticada en los últimos 90 s. No equivale a disponibilidad operativa.</p></div>
        <label className="flex items-center gap-2 text-slate-300"><input type="checkbox" checked={onlyOnline} onChange={event => setOnlyOnline(event.target.checked)} />Solo en línea</label>
      </div>
      {/* Modal de Agregar Unidad */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="my-auto max-h-[90vh] overflow-y-auto w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 font-mono text-xs space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h3 className="font-bold text-sm text-white">{editing ? 'EDITAR UNIDAD' : 'NUEVA UNIDAD'}</h3>
              <button 
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateUnit} className="space-y-3">
              <div>
                <label className="block text-slate-400 mb-1">CÓDIGO DE IDENTIFICACIÓN *</label>
                <input
                  type="text"
                  required
                  placeholder="Ej. POL-003, AMB-005"
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">TIPO DE RECURSO *</label>
                <select
                  value={newType}
                  onChange={(e) => setNewType(e.target.value as UnitType)}
                  className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white"
                >
                  <option value="POLICIA">POLICÍA</option>
                  <option value="AMBULANCIA">AMBULANCIA</option>
                  <option value="BOMBEROS">BOMBEROS</option>
                  <option value="PROTECCION_CIVIL">PROTECCIÓN CIVIL</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">DESCRIPCIÓN VEHÍCULO *</label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Patrulla Dodge Charger Interceptor"
                  value={newVehicle}
                  onChange={(e) => setNewVehicle(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">PLACA / MATRÍCULA OFICIAL</label>
                <input
                  type="text"
                  placeholder="Ej. MX-911-04"
                  value={newPlaca}
                  onChange={(e) => setNewPlaca(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white"
                />
              </div>

              <label className="block text-slate-400">PERSONAL (separado por comas)<input value={newPersonal} onChange={e=>setNewPersonal(e.target.value)} className="mt-1 w-full rounded border border-slate-800 bg-slate-950 p-2 text-white" /></label>
              <div className="grid grid-cols-2 gap-3"><label className="text-slate-400">LATITUD<input type="number" step="any" min={-90} max={90} required={newLon!==''} value={newLat} onChange={e=>setNewLat(e.target.value)} className="mt-1 w-full rounded border border-slate-800 bg-slate-950 p-2 text-white"/></label><label className="text-slate-400">LONGITUD<input type="number" step="any" min={-180} max={180} required={newLat!==''} value={newLon} onChange={e=>setNewLon(e.target.value)} className="mt-1 w-full rounded border border-slate-800 bg-slate-950 p-2 text-white"/></label></div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded bg-slate-800 text-slate-300"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded bg-purple-600 text-white font-bold"
                >
                  {saving ? 'Guardando…' : 'Guardar unidad'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Filtros */}
      <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3 font-mono text-xs">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-500" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por código, vehículo o personal..."
              className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-white focus:outline-none focus:ring-1 focus:ring-purple-500"
            />
          </div>

          <div>
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-1 focus:ring-purple-500"
            >
              <option value="TODOS">Todos los Tipos</option>
              <option value="POLICIA">Policía</option>
              <option value="AMBULANCIA">Ambulancia</option>
              <option value="BOMBEROS">Bomberos</option>
              <option value="PROTECCION_CIVIL">Protección Civil</option>
            </select>
          </div>

          <div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-1 focus:ring-purple-500"
            >
              <option value="TODOS">Todos los Estados</option>
              <option value="DISPONIBLE">DISPONIBLE</option>
              <option value="ASIGNADA">ASIGNADA</option>
              <option value="EN_CAMINO">EN CAMINO</option>
              <option value="EN_SITIO">EN SITIO</option>
              <option value="FUERA_DE_SERVICIO">FUERA DE SERVICIO</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tabla Profesional de Unidades */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-xs">
            <thead className="bg-slate-950 text-slate-400 border-b border-slate-800 uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3 px-4">Código</th>
                <th className="py-3 px-4">Tipo</th>
                <th className="py-3 px-4">Estado Operativo</th>
                <th className="py-3 px-4">Conexión / GPS</th>
                <th className="py-3 px-4">Personal a Bordo</th>
                <th className="py-3 px-4">Usuario Asignado</th>
                <th className="py-3 px-4">Vehículo</th>
                <th className="py-3 px-4">Incidente Asignado</th>
                <th className="py-3 px-4">Última Actualización</th>
                <th className="py-3 px-4 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredUnits.map((unit) => (
                <tr 
                  key={unit.id}
                  className="hover:bg-slate-800/60 transition-colors"
                >
                  <td className="py-3 px-4 font-bold text-purple-400">
                    <NavLink to={`/units/${unit.id}`} className="hover:underline">
                      {unit.codigo}
                    </NavLink>
                  </td>
                  <td className="py-3 px-4 text-white font-sans font-medium">{unit.tipo}</td>
                  <td className="py-3 px-4">
                    <select
                      value={unit.estado}
                      onChange={(e) => updateUnitStatus(unit.id, e.target.value as UnitStatus)}
                      className="bg-slate-950 border border-slate-700 text-xs font-mono font-bold rounded px-2 py-1 text-white focus:outline-none focus:ring-1 focus:ring-purple-500"
                    >
                      <option value="DISPONIBLE">DISPONIBLE</option>
                      <option value="ASIGNADA">ASIGNADA</option>
                      <option value="EN_CAMINO">EN CAMINO</option>
                      <option value="EN_SITIO">EN SITIO</option>
                      <option value="FUERA_DE_SERVICIO">FUERA DE SERVICIO</option>
                    </select>
                  </td>
                  <td className="py-3 px-4"><UnitPresenceBadge unit={unit} now={now} /></td>
                  <td className="py-3 px-4 text-slate-300 font-sans">
                    {unit.personal.join(', ')}
                  </td>
                  <td className="py-3 px-4 text-emerald-400 font-sans">
                    {unit.usuario_asignado || <span className="text-slate-600">—</span>}
                  </td>
                  <td className="py-3 px-4 text-slate-400 font-sans truncate max-w-[160px]">
                    {unit.vehiculo}
                  </td>
                  <td className="py-3 px-4 text-blue-400 font-bold">
                    {unit.incidente_asignado || <span className="text-slate-600 font-normal">Libre</span>}
                  </td>
                  <td className="py-3 px-4 text-slate-500 text-[11px]">
                    {new Date(unit.ultima_actualizacion).toLocaleString('es-MX')}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <NavLink
                      to={`/units/${unit.id}`}
                      className="p-1.5 rounded bg-slate-800 hover:bg-purple-600 hover:text-white text-slate-400 inline-flex transition-colors"
                      title="Ver Ficha de Unidad"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </NavLink>
                    {canManage && <><button onClick={()=>openForm(unit)} aria-label={`Editar ${unit.codigo}`} className="ml-2 rounded bg-slate-800 p-1.5 text-blue-300 hover:bg-slate-700"><Edit className="h-3.5 w-3.5"/></button><button disabled={!!unit.incidente_id} title={unit.incidente_id?'Libera primero la unidad':'Eliminar unidad'} onClick={()=>void remove(unit)} aria-label={`Eliminar ${unit.codigo}`} className="ml-2 rounded bg-slate-800 p-1.5 text-red-400 disabled:opacity-30"><Trash2 className="h-3.5 w-3.5"/></button></>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
