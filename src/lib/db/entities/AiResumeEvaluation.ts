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
  @Column({ type: "text", name: "resume_url" })
  resumeUrl!: string;

  /** Cloudinary URL of the JD PDF — null when HR used the manual form */
  @Column({ type: "text", nullable: true, name: "jd_url" })
  jdUrl!: string | null;

  /** Role title from manual form; null when a JD file was uploaded */
  @Column({ type: "varchar", length: 255, nullable: true, name: "jd_role" })
  jdRole!: string | null;

  /**
   * FK column. The paired @ManyToOne below creates the FOREIGN KEY constraint
   * to users.id with ON DELETE CASCADE.
   */
  @Column({ type: "uuid", name: "creator_id" })
  @Index("idx_are_creator_id")
  creatorId!: string;

  @ManyToOne(() => User, { nullable: false, onDelete: "CASCADE", eager: false })
  @JoinColumn({ name: "creator_id" })
  creator!: User;

  /** Denormalised — avoids a users join when filtering the company's evaluations */
  @Column({ type: "uuid", nullable: true, name: "company_id" })
  @Index("idx_are_company_id")
  companyId!: string | null;

  /** Full AnalysisReport JSON returned by Groq */
  @Column({ type: "jsonb", name: "report_data" })
  reportData!: object;

  @CreateDateColumn({ type: "timestamptz", name: "created_at" })
  @Index("idx_are_created_at")
  createdAt!: Date;
}
