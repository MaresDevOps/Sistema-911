import { useCallback, useEffect, useState } from 'react';
import { Edit, Plus, Search, Shield, UserCheck, X, UserX } from 'lucide-react';
import { useConfirmation } from '../context/ConfirmationContext';
import { useAuth } from '../context/AuthContext';
import type { UserAccount } from '../types/cad.types';

type Role = {id:UserAccount['rol'];nombre:string;descripcion:string};
type UnitOption = {id:string;codigo:string};
const empty = { nombre:'',username:'',email:'',rol:'OPERATOR' as UserAccount['rol'],estado:'ACTIVO' as UserAccount['estado'],password:'',unidad_codigo:'' };
export const UsersPage = () => {
  const confirmAction = useConfirmation();
  const {token,user} = useAuth();
  const [users,setUsers] = useState<UserAccount[]>([]);
  const [roles,setRoles] = useState<Role[]>([]);
  const [unitOptions,setUnitOptions] = useState<UnitOption[]>([]);
  const [form,setForm] = useState(empty);
  const [editing,setEditing] = useState<string|null>(null);
  const [open,setOpen] = useState(false);
  const [loading,setLoading] = useState(true);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [query,setQuery] = useState('');
  const request = useCallback(async (path:string,method='GET',body?:unknown) => {
    const response=await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}/api/users${path}`,{
      method,headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),
    });
    const data=await response.json();
    if(!response.ok) throw new Error(data.message || 'No se pudo completar la operación');
    return data;
  },[token]);
  const load=useCallback(async()=>{
    const [accounts,catalog]=await Promise.all([request(''),request('/roles')]);
    setUsers(accounts);setRoles(catalog);
    const base=import.meta.env.VITE_API_URL || 'http://localhost:3000';
    const unitsResponse=await fetch(`${base}/api/units`,{headers:{Authorization:`Bearer ${token}`}});
    if(unitsResponse.ok) setUnitOptions((await unitsResponse.json()).map((unit:{id:string;codigo:string})=>({id:unit.id,codigo:unit.codigo})));
  },[request,token]);
  useEffect(()=>{if(user?.role!=='ADMIN'){setLoading(false);return;}let cancelled=false;setLoading(true);void load().catch(e=>{if(!cancelled)setError(e.message);}).finally(()=>{if(!cancelled)setLoading(false);});return()=>{cancelled=true;};},[load,user?.role]);
  const save=async(e:React.FormEvent)=>{
    e.preventDefault();if(busy)return;setBusy(true);setError('');
    try{await request(editing?`/${editing}`:'',editing?'PATCH':'POST',form);await load();setOpen(false);}
    catch(e){setError(e instanceof Error?e.message:'No se pudo guardar');}finally{setBusy(false);}
  };
  const disable=async(account:UserAccount)=>{
    if(busy || !await confirmAction({title:'Desactivar usuario',message:`${account.username} perderá el acceso al sistema. Su historial y auditoría se conservarán.`,confirmLabel:'Desactivar usuario',tone:'danger'}))return;
    setBusy(true);setError('');try{await request(`/${account.id}`,'DELETE');await load();}catch(e){setError(e instanceof Error?e.message:'No se pudo desactivar');}finally{setBusy(false);}
  };
  const edit=(account?:UserAccount)=>{setEditing(account?.id || null);setForm(account?{nombre:account.nombre,username:account.username,email:account.email,rol:account.rol,estado:account.estado,password:'',unidad_codigo:account.rol==='UNIT'?(account.unidad_codigo||''):''}:empty);setError('');setOpen(true);};
  if(user?.role!=='ADMIN')return <div className="rounded-xl border border-slate-800 bg-slate-900 p-6"><Shield className="mb-3 text-amber-400"/><h1 className="text-lg font-semibold">Acceso reservado a administradores</h1><p className="mt-2 text-slate-400">Tu rol permite trabajar con la operación, pero no administrar cuentas.</p></div>;
  const filtered=users.filter(account=>`${account.nombre} ${account.username} ${account.email}`.toLowerCase().includes(query.toLowerCase()));
  const field='mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none';
  return <div className="space-y-6">
    <div className="flex flex-wrap items-start justify-between gap-4"><div><h1 className="flex items-center gap-2 text-2xl font-semibold"><UserCheck className="text-blue-400"/>Usuarios y roles</h1><p className="mt-1 text-sm text-slate-400">Cuentas, permisos y acceso al centro de operaciones.</p></div><button onClick={()=>edit()} className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold"><Plus size={16}/>Nuevo usuario</button></div>
    <div className="grid gap-3 md:grid-cols-3">{roles.map(role=><div key={role.id} className="rounded-xl border border-slate-800 bg-slate-900 p-4"><div className="text-sm font-semibold text-blue-300">{role.nombre}</div><p className="mt-1 text-xs leading-5 text-slate-400">{role.descripcion}</p></div>)}</div>
    {error&&!open&&<p role="alert" className="rounded-lg border border-red-500/30 bg-red-950/30 p-3 text-sm text-red-300">{error}</p>}
    <div className="rounded-xl border border-slate-800 bg-slate-900"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 p-4"><label className="flex items-center gap-2 text-slate-400"><Search size={16}/><input aria-label="Buscar usuarios" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar nombre, usuario o correo" className="w-64 max-w-full bg-transparent text-sm text-white outline-none"/></label><span className="text-xs text-slate-400">{filtered.length} usuarios</span></div>
    <div className="overflow-x-auto"><table className="w-full whitespace-nowrap text-left text-sm"><thead className="bg-slate-950/50 text-xs text-slate-400"><tr>{['Nombre / usuario','Correo','Rol','Unidad','Estado','Último acceso','Acciones'].map(title=><th key={title} className="px-4 py-3 font-medium">{title}</th>)}</tr></thead><tbody className="divide-y divide-slate-800">{filtered.map(account=><tr key={account.id}><td className="px-4 py-3"><div className="font-medium">{account.nombre}</div><div className="text-xs text-slate-500">@{account.username}</div></td><td className="px-4 py-3 text-slate-400">{account.email||'Sin correo'}</td><td className="px-4 py-3"><span className="rounded-md bg-blue-500/10 px-2 py-1 text-xs text-blue-300">{account.rol}</span></td><td className="px-4 py-3 text-slate-400">{account.unidad_codigo||'—'}</td><td className={`px-4 py-3 text-xs ${account.estado==='ACTIVO'?'text-emerald-400':'text-slate-500'}`}>{account.estado}</td><td className="px-4 py-3 text-xs text-slate-400">{account.ultimo_acceso?new Date(account.ultimo_acceso).toLocaleString('es-MX'):'Sin acceso registrado'}</td><td className="px-4 py-3"><div className="flex gap-2"><button disabled={busy} onClick={()=>edit(account)} aria-label={`Editar ${account.username}`} className="rounded-lg border border-slate-700 p-2 text-slate-300 hover:bg-slate-800"><Edit size={16}/></button><button disabled={busy||account.id===user.id||account.estado==='INACTIVO'} onClick={()=>void disable(account)} aria-label={`Desactivar ${account.username}`} className="rounded-lg border border-red-900/50 p-2 text-red-400 disabled:opacity-30"><UserX size={16}/></button></div></td></tr>)}</tbody></table></div>
    {loading?<p className="p-6 text-sm text-slate-400">Cargando usuarios…</p>:!filtered.length&&<p className="p-6 text-sm text-slate-400">No hay usuarios que coincidan.</p>}</div>
    {open&&<div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/80 p-4"><section role="dialog" aria-modal="true" aria-labelledby="user-form-title" className="my-auto w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl"><div className="mb-5 flex items-center justify-between"><h2 id="user-form-title" className="text-lg font-semibold">{editing?'Editar usuario':'Nuevo usuario'}</h2><button disabled={busy} onClick={()=>setOpen(false)} aria-label="Cerrar formulario"><X size={20}/></button></div><form onSubmit={save} className="space-y-4">
      {error&&<p role="alert" className="text-sm text-red-300">{error}</p>}
      <label className="block text-xs text-slate-400">Nombre completo<input required maxLength={150} value={form.nombre} onChange={e=>setForm({...form,nombre:e.target.value})} className={field}/></label>
      <div className="grid gap-4 sm:grid-cols-2"><label className="text-xs text-slate-400">Usuario<input required pattern="[a-zA-Z0-9_.\-]{3,50}" maxLength={50} autoComplete="off" value={form.username} onChange={e=>setForm({...form,username:e.target.value})} className={field}/></label><label className="text-xs text-slate-400">Correo<input type="email" maxLength={254} value={form.email} onChange={e=>setForm({...form,email:e.target.value})} className={field}/></label></div>
      <div className="grid grid-cols-2 gap-4"><label className="text-xs text-slate-400">Rol<select value={form.rol} onChange={e=>setForm({...form,rol:e.target.value as UserAccount['rol'],unidad_codigo:e.target.value==='UNIT'?form.unidad_codigo:''})} className={field}>{roles.map(role=><option key={role.id} value={role.id}>{role.nombre}</option>)}</select></label><label className="text-xs text-slate-400">Estado<select value={form.estado} onChange={e=>setForm({...form,estado:e.target.value as UserAccount['estado']})} className={field}><option value="ACTIVO">Activo</option><option value="INACTIVO">Inactivo</option></select></label></div>
      <label className="block text-xs text-slate-400">Unidad asignada (solo para rol Unidad)<select disabled={form.rol!=='UNIT'} required={form.rol==='UNIT'} value={form.unidad_codigo} onChange={e=>setForm({...form,unidad_codigo:e.target.value})} className={field}><option value="">Sin unidad</option>{unitOptions.map(unit=><option key={unit.id} value={unit.codigo}>{unit.codigo}</option>)}</select></label>
      <label className="block text-xs text-slate-400">{editing?'Nueva contraseña (opcional)':'Contraseña'}<input type="password" autoComplete="new-password" required={!editing} minLength={8} maxLength={72} value={form.password} onChange={e=>setForm({...form,password:e.target.value})} className={field}/><span className="mt-1 block text-slate-500">{editing?'Déjala vacía para conservar la actual.':'Mínimo 8 caracteres.'}</span></label>
      <div className="flex justify-end gap-3 border-t border-slate-800 pt-4"><button type="button" disabled={busy} onClick={()=>setOpen(false)} className="rounded-lg px-4 py-2 text-sm text-slate-300">Cancelar</button><button disabled={busy} className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold disabled:opacity-50">{busy?'Guardando…':'Guardar usuario'}</button></div>
    </form></section></div>}
  </div>;
};
