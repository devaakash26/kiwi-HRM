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
import { User } from "./User";

@Entity("ai_resume_evaluations")
@Index("idx_are_creator_created_at", ["creatorId", "createdAt"])
export class AiResumeEvaluation {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  /** Cloudinary URL of the uploaded resume PDF */
  @Column({ type: "text" })
  resumeUrl!: string;

  /** Cloudinary URL of the uploaded JD PDF (null when HR used manual form) */
  @Column({ type: "text", nullable: true })
  jdUrl!: string | null;

  /** Role/position title — populated from manual form or extracted from JD file */
  @Column({ type: "varchar", length: 255, nullable: true })
  jdRole!: string | null;

  @Column({ type: "uuid" })
  @Index("idx_are_creator_id")
  creatorId!: string;

  /** Denormalised for fast company-level queries without a join */
  @Column({ type: "uuid", nullable: true })
  @Index("idx_are_company_id")
  companyId!: string | null;

  /** Full AnalysisReport JSON as returned by the AI */
  @Column({ type: "jsonb" })
  reportData!: object;

  @CreateDateColumn({ type: "timestamptz" })
  @Index("idx_are_created_at")
  createdAt!: Date;

  @ManyToOne(() => User, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "creatorId" })
  creator!: User;
}
