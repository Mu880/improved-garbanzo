import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { ReportEntity } from './report.entity';

/**
 * 被拦截流明细表，对应 Python models.BlockedFlowInfo。
 * 外键关联 report，删除报告时级联删除明细。
 */
@Entity('blocked_flows')
export class BlockedFlowEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => ReportEntity, (report) => report.blockedFlows, {
    onDelete: 'CASCADE',
  })
  report: ReportEntity;

  @Column({ length: 500 })
  flow: string;

  @Column({ length: 255 })
  reason: string;

  @Column()
  packets: number;
}
