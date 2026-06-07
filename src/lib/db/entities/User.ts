import "reflect-metadata";
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from "typeorm";
import { Company } from "./Company";

export enum Role {
  SUPER_ADMIN = "SUPER_ADMIN",
  ADMIN = "ADMIN",
  USER = "USER",
}

export enum UserStatus {
  ACTIVE = "ACTIVE",
  INACTIVE = "INACTIVE",
  PAUSED = "PAUSED",
}

@Entity("users")
export class User {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ type: "varchar", length: 255, nullable: true })
  name!: string | null;

  @Column({ type: "varchar", length: 255, unique: true })
  email!: string;

  @Column({ type: "varchar", nullable: true })
  password!: string | null;

  @Column({ type: "varchar", nullable: true })
  image!: string | null;

  @Column({ type: "enum", enum: Role, default: Role.USER })
  role!: Role;

  @Column({ type: "enum", enum: UserStatus, default: UserStatus.ACTIVE })
  status!: UserStatus;

  @Column({ type: "varchar", nullable: true, unique: true })
  googleId!: string | null;

  @Column({ type: "varchar", length: 20, nullable: true })
  phone!: string | null;

  @Column({ type: "varchar", length: 100, nullable: true })
  designation!: string | null;

  @Column({ type: "varchar", length: 100, nullable: true })
  department!: string | null;

  @Column({ type: "uuid", nullable: true })
  companyId!: string | null;

  @ManyToOne(() => Company, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "companyId" })
  company!: Company | null;

  @Column({ type: "boolean", default: true })
  isActive!: boolean;

  @Column({ type: "date", nullable: true })
  dateOfBirth!: string | null;

  @Column({ type: "text", nullable: true })
  bio!: string | null;

  @Column({ type: "boolean", default: false })
  onboardingCompleted!: boolean;

  @Column({ type: "boolean", default: false })
  emailVerified!: boolean;

  @Column({ type: "varchar", length: 6, nullable: true })
  emailVerificationOtp!: string | null;

  @Column({ type: "timestamp", nullable: true })
  emailVerificationOtpExpiresAt!: Date | null;

  @Column({ type: "timestamp", nullable: true })
  lastLoginAt!: Date | null;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
