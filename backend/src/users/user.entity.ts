import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity({ name: 'users' })
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // Stored lowercase; the service normalises it before saving.
  @Column({ type: 'varchar', length: 30, unique: true })
  username: string;

  // bcrypt hash. select: false keeps it out of normal queries;
  // only the login query asks for it explicitly.
  @Column({
    name: 'password_hash',
    type: 'varchar',
    length: 60,
    select: false,
  })
  passwordHash: string;

  @CreateDateColumn({ name: 'created_at', type: 'datetime', precision: 6 })
  createdAt: Date;
}
