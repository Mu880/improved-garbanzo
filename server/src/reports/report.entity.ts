import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { BlockedFlowEntity } from './blocked-flow.entity';

/**
 * DPI 分析报告持久化表。对应 Python 版只返回内存对象、不落库的能力升级。
 * appBreakdown / detectedSnis / warnings 使用 MySQL JSON 列存储。
 */
@Entity('reports')
export class ReportEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 255 })
  filename: string;

  @Column({ name: 'total_packets' })
  totalPackets: number;

  @Column({ name: 'tcp_packets' })
  tcpPackets: number;

  @Column({ name: 'udp_packets' })
  udpPackets: number;

  @Column({ name: 'total_bytes' })
  totalBytes: number;

  @Column()
  forwarded: number;

  @Column()
  dropped: number;

  @Column({ name: 'app_breakdown', type: 'json' })
  appBreakdown: Record<string, number>;

  @Column({ name: 'detected_snis', type: 'json' })
  detectedSnis: string[];

  @Column({ type: 'json' })
  warnings: string[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @OneToMany(() => BlockedFlowEntity, (flow) => flow.report, {
    cascade: true,
    eager: true,
  })
  blockedFlows: BlockedFlowEntity[];
}
