import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('units')
export class Unit {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  code: string;

  @Column()
  type: string; // POLICE, AMBULANCE, FIRE, CIVIL_PROTECTION

  @Column({ default: 'DISPONIBLE' })
  status: string; // DISPONIBLE, ASIGNADA, EN_CAMINO, EN_SITIO, FUERA_DE_SERVICIO

  @Column({ type: 'float', nullable: true })
  latitude: number;

  @Column({ type: 'float', nullable: true })
  longitude: number;

  @UpdateDateColumn()
  lastUpdatedAt: Date;
}
