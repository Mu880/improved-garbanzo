import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

/** 规则类型，对应 Python rules.RuleManager 的三个集合。 */
export enum RuleType {
  IP = 'IP',
  APP = 'APP',
  DOMAIN = 'DOMAIN',
}

/**
 * 拦截规则表，替代 Python 版的内存 set。
 * (rule_type, value) 唯一，避免重复添加。
 */
@Entity('rules')
@Index(['ruleType', 'value'], { unique: true })
export class RuleEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'rule_type', type: 'enum', enum: RuleType })
  ruleType: RuleType;

  @Column({ length: 255 })
  value: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
