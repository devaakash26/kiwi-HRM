import "reflect-metadata";
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from "typeorm";
import { User } from "./User";

export enum PostType {
  POST = "POST",
  POLL = "POLL",
  PRAISE = "PRAISE",
}

@Entity("posts")
export class Post {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ type: "text" })
  content!: string;

  @Column({ type: "varchar", enum: PostType, default: PostType.POST })
  type!: PostType;

  @Column({ type: "uuid" })
  authorId!: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "authorId" })
  author!: User;

  @Column({ type: "uuid", nullable: true })
  companyId!: string | null;

  @CreateDateColumn()
  createdAt!: Date;
}
