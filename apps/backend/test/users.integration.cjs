// Run from apps/backend after building. All temporary users are rolled back.
const assert=require('node:assert/strict');
const {DataSource}=require('typeorm');
const {JwtService}=require('@nestjs/jwt');
const {Reflector}=require('@nestjs/core');
const {UsersService}=require('../dist/users/users.service');
const {AuthService}=require('../dist/auth/auth.service');
const {JwtAuthGuard}=require('../dist/auth/jwt-auth.guard');
const {RolesGuard}=require('../dist/auth/roles.guard');
require('dotenv').config({quiet:true});
(async()=>{
 const db=new DataSource({type:'postgres',host:process.env.DB_HOST,port:+process.env.DB_PORT,username:process.env.DB_USER,password:process.env.DB_PASSWORD,database:process.env.DB_NAME});
 await db.initialize();const runner=db.createQueryRunner();await runner.startTransaction();
 const adapter={query:(...args)=>runner.query(...args),transaction:fn=>runner.manager.transaction(fn)};
 const users=new UsersService(adapter);const jwt=new JwtService({secret:process.env.JWT_SECRET});const auth=new AuthService(jwt,adapter);const guard=new JwtAuthGuard(jwt,adapter);
 try{
  const [admin]=await runner.query("SELECT u.id FROM usuarios u JOIN roles r ON r.id=u.rol_id WHERE r.nombre='admin' AND u.activo LIMIT 1");
  assert.ok(admin,'Existing active admin required');
  const input={username:`test_${Date.now()}`,nombre:'Prueba temporal',email:'test@example.invalid',rol:'OPERATOR',estado:'ACTIVO',password:'PruebaTemporal2026!'};
  const created=await users.save(null,input,admin.id);assert.equal(created.rol,'OPERATOR');assert.equal(created.password_hash,undefined);
  const session=await auth.login({username:input.username,password:input.password});
  assert.equal(session.user.id,created.id);assert.equal(session.user.role,'OPERATOR');
  const request={headers:{authorization:`Bearer ${session.token}`}};
  const context={switchToHttp:()=>({getRequest:()=>request}),getHandler:()=>()=>{},getClass:()=>class {}};
  await guard.canActivate(context);assert.equal(request.user.role,'OPERATOR');
  const handler=()=>{};Reflect.defineMetadata('cad_roles',['ADMIN'],handler);
  const roleContext={...context,getHandler:()=>handler,getClass:()=>class {}};
  assert.throws(()=>new RolesGuard(new Reflector()).canActivate(roleContext),e=>e.status===403);
  await users.save(created.id,{...input,rol:'SUPERVISOR',nombre:'Nombre actualizado',password:''},admin.id);
  await guard.canActivate(context);assert.equal(request.user.role,'SUPERVISOR');
  assert.equal((await auth.validateUser(input.username,input.password)).role,'SUPERVISOR');
  await assert.rejects(users.disable(admin.id,admin.id),e=>e.status===409);
  await users.disable(created.id,admin.id);
  await assert.rejects(guard.canActivate(context),e=>e.status===401);
  assert.equal(await auth.validateUser(input.username,input.password),null);
  assert.equal(await auth.validateUser('admin','contraseña_incorrecta'),null);
  await users.save(created.id,{...input,rol:'OPERATOR',password:'OtraTemporal2026!'},admin.id);
  assert.equal(await auth.validateUser(input.username,input.password),null);
  assert.ok(await auth.validateUser(input.username,'OtraTemporal2026!'));
  const [count]=await runner.query("SELECT COUNT(*)::int AS total FROM usuarios u JOIN roles r ON r.id=u.rol_id WHERE lower(r.nombre)='admin' AND u.activo");
  if(count.total===1){const old=(await users.findAll()).find(u=>u.id===admin.id);await assert.rejects(users.save(admin.id,{...old,rol:'OPERATOR'},admin.id),e=>e.status===409);}
  console.log('OK: alta, edición, contraseña, roles vigentes, permisos, desactivación, reactivación y protección del administrador');
 }finally{await runner.rollbackTransaction();await runner.release();await db.destroy();console.log('Usuarios de prueba revertidos');}
})().catch(e=>{console.error(e);process.exitCode=1;});
