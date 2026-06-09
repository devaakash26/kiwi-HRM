import "reflect-metadata";
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  ManyToOne,
  JoinColumn,
} from "typeorm";
import { User } from "./User";

export enum AiResumeBatchStatus {
  PENDING = "PENDING",
  PROCESSING = "PROCESSING",
  COMPLETED = "COMPLETED",
  FAILED = "FAILED",
}

@Entity("ai_resume_batches")
@Index("idx_arb_creator_created_at", ["creatorId", "createdAt"])
export class AiResumeBatch {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  /** User-facing label — auto-generated from the JD role + date if not provided */
  @Column({ type: "varchar", length: 255, nullable: true, name: "title" })
  title!: string | null;

  /** Cloudinary URL of the JD PDF — null when HR used the manual form */
  @Column({ type: "text", nullable: true, name: "jd_url" })
  jdUrl!: string | null;

  /** Manual JD fields — used to rebuild the prompt for each resume when no JD file was uploaded */
  @Column({ type: "varchar", length: 255, nullable: true, name: "jd_role" })
  jdRole!: string | null;

  @Column({ type: "jsonb", nullable: true, name: "jd_skills" })
  jdSkills!: string[] | null;

  @Column({ type: "text", nullable: true, name: "jd_bio" })
  jdBio!: string | null;

  @Column({ type: "text", nullable: true, name: "jd_description" })
  jdDescription!: string | null;

  @Column({ type: "uuid", name: "creator_id" })
  @Index("idx_arb_creator_id")
  creatorId!: string;

  @ManyToOne(() => User, { nullable: false, onDelete: "CASCADE", eager: false })
  @JoinColumn({ name: "creator_id" })
  creator!: User;

  /** Denormalised — avoids a users join when filtering the company's batches */
  @Column({ type: "uuid", nullable: true, name: "company_id" })
  @Index("idx_arb_company_id")
  companyId!: string | null;

  @Column({
    type: "enum",
    enum: AiResumeBatchStatus,
    default: AiResumeBatchStatus.PENDING,
    name: "status",
  })
  status!: AiResumeBatchStatus;

  @Column({ type: "int", name: "total_count" })
  totalCount!: number;

  @Column({ type: "int", default: 0, name: "completed_count" })
  completedCount!: number;

  @Column({ type: "int", default: 0, name: "failed_count" })
  failedCount!: number;

  @CreateDateColumn({ type: "timestamptz", name: "created_at" })
  @Index("idx_arb_created_at")
  createdAt!: Date;

  @UpdateDateColumn({ type: "timestamptz", name: "updated_at" })
  updatedAt!: Date;
}
