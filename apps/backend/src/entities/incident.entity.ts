import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('incidents')
export class Incident {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  folio: string; // EMG-2026-000001

  @Column({ nullable: true })
  callId: string;

  @Column({ nullable: true })
  operatorId: string;

  @Column()
  category: string;

  @Column({ default: 'NORMAL' })
  priority: string;

  @Column('text')
  description: string;

  @Column({ nullable: true })
  address: string;

  @Column({ type: 'float', nullable: true })
  latitude: number;

  @Column({ type: 'float', nullable: true })
  longitude: number;

  @Column({ default: 'NUEVO' })
  status: string; // NUEVO, EN_ATENCION, UNIDAD_ASIGNADA, EN_SITIO, RESUELTO, CANCELADO

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
