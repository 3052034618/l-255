import { 
  Map, 
  Leaf, 
  ClipboardList, 
  Bug, 
  Cpu, 
  Database, 
  Construction 
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface EmptyProps {
  type?: 'greenland' | 'plant' | 'workorder' | 'pest' | 'device' | 'data';
  title?: string;
  description?: string;
  className?: string;
}

const typeConfig: Record<string, { icon: typeof Map; title: string; description: string; color: string }> = {
  greenland: {
    icon: Map,
    title: '暂无绿地数据',
    description: '还没有添加任何绿化区域信息',
    color: 'text-emerald-500',
  },
  plant: {
    icon: Leaf,
    title: '暂无植物数据',
    description: '植物知识库正在完善中',
    color: 'text-green-500',
  },
  workorder: {
    icon: ClipboardList,
    title: '暂无工单数据',
    description: '当前没有待处理的养护工单',
    color: 'text-blue-500',
  },
  pest: {
    icon: Bug,
    title: '暂无病虫害预警',
    description: '当前没有发现病虫害问题',
    color: 'text-amber-500',
  },
  device: {
    icon: Cpu,
    title: '暂无设备数据',
    description: '还没有注册任何设备信息',
    color: 'text-cyan-500',
  },
  data: {
    icon: Database,
    title: '暂无数据',
    description: '相关数据正在统计中',
    color: 'text-slate-500',
  },
};

export default function Empty({ 
  type = 'data', 
  title, 
  description, 
  className 
}: EmptyProps) {
  const config = typeConfig[type] || typeConfig.data;
  const IconComp = config.icon;
  const displayTitle = title || config.title;
  const displayDescription = description || config.description;

  return (
    <div className={cn(
      'flex flex-col items-center justify-center py-16 px-4',
      'rounded-2xl border border-dashed border-slate-700/50 bg-slate-900/30',
      className
    )}>
      <div className="relative mb-6">
        <div className={cn(
          'w-20 h-20 rounded-2xl flex items-center justify-center',
          'bg-slate-800/60 border border-slate-700/50',
        )}>
          <IconComp className={cn('w-10 h-10', config.color)} strokeWidth={1.5} />
        </div>
        <div className={cn(
          'absolute -bottom-1 -right-1 w-7 h-7 rounded-xl',
          'bg-slate-900 border border-slate-700/50 flex items-center justify-center'
        )}>
          <Construction className="w-3.5 h-3.5 text-slate-500" />
        </div>
      </div>
      
      <h3 className="text-lg font-semibold text-white mb-2">
        {displayTitle}
      </h3>
      <p className="text-sm text-slate-500 text-center max-w-sm">
        {displayDescription}
      </p>
    </div>
  );
}
