import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('llamadas')
export class Call {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'call_id', length: 100, unique: true })
  callId: string;

  @Column({ name: 'caller_id', length: 50, nullable: true })
  callerId: string;

  @Column({ name: 'channel', length: 50, nullable: true })
  channel: string;

  @Column({ name: 'provider', length: 50, nullable: true, default: 'PJSIP' })
  provider: string;

  @Column({ name: 'estado', length: 20, default: 'incoming' })
  estado: string; // incoming, answered, ended

  @CreateDateColumn({
    name: 'fecha_hora_entrada',
    type: 'timestamp with time zone',
  })
  fechaHoraEntrada: Date;

  @Column({
    name: 'fecha_hora_contestada',
    type: 'timestamp with time zone',
    nullable: true,
  })
  fechaHoraContestada: Date;

  @Column({
    name: 'fecha_hora_fin',
    type: 'timestamp with time zone',
    nullable: true,
  })
  fechaHoraFin: Date;

  @Column({ name: 'operador_id', type: 'uuid', nullable: true })
  operadorId: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp with time zone' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamp with time zone' })
  updatedAt: Date;
}
