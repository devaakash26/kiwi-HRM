import "reflect-metadata";
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
  ManyToOne,
  JoinColumn,
} from "typeorm";
import { AiResumeBatch } from "./AiResumeBatch";
import { AiResumeEvaluation } from "./AiResumeEvaluation";

export enum AiResumeBatchItemStatus {
  PENDING = "PENDING",
  PROCESSING = "PROCESSING",
  COMPLETED = "COMPLETED",
  FAILED = "FAILED",
}

@Entity("ai_resume_batch_items")
@Index("idx_arbi_batch_status", ["batchId", "status"])
export class AiResumeBatchItem {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ type: "uuid", name: "batch_id" })
  @Index("idx_arbi_batch_id")
  batchId!: string;

  @ManyToOne(() => AiResumeBatch, { nullable: false, onDelete: "CASCADE", eager: false })
  @JoinColumn({ name: "batch_id" })
  batch!: AiResumeBatch;

  /** Cloudinary URL of the candidate's resume PDF */
  @Column({ type: "text", name: "resume_url" })
  resumeUrl!: string;

  @Column({ type: "varchar", length: 255, nullable: true, name: "resume_file_name" })
  resumeFileName!: string | null;

  @Column({
    type: "enum",
    enum: AiResumeBatchItemStatus,
    default: AiResumeBatchItemStatus.PENDING,
    name: "status",
  })
  status!: AiResumeBatchItemStatus;

  /** Set once analysis succeeds — links to the persisted full report */
  @Column({ type: "uuid", nullable: true, name: "evaluation_id" })
  evaluationId!: string | null;

  @ManyToOne(() => AiResumeEvaluation, { nullable: true, onDelete: "SET NULL", eager: false })
  @JoinColumn({ name: "evaluation_id" })
  evaluation!: AiResumeEvaluation | null;

  @Column({ type: "text", nullable: true, name: "error_message" })
  errorMessage!: string | null;

  @CreateDateColumn({ type: "timestamptz", name: "created_at" })
  createdAt!: Date;
}
