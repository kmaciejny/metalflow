import { Queue, Worker } from 'bullmq';
import { agentRegistry } from './index.js';
import type { AgentName, AgentTask } from './types.js';

let agentQueue: Queue | null = null;
let agentWorker: Worker | null = null;

export function initAgentQueue(redisUrl: string) {
  const connection = { url: redisUrl };

  agentQueue = new Queue('agent-tasks', { connection });

  agentWorker = new Worker(
    'agent-tasks',
    async (job) => {
      const task: AgentTask = job.data;
      const agent = agentRegistry[task.agentName];

      if (!agent) {
        throw new Error(`Unknown agent: ${task.agentName}`);
      }

      return agent.handle(task);
    },
    { connection }
  );

  agentWorker.on('completed', (job) => {
    console.log(`[QUEUE] Job ${job.id} completed for agent: ${job.data.agentName}`);
  });

  agentWorker.on('failed', (job, err) => {
    console.error(`[QUEUE] Job ${job?.id} failed:`, err.message);
  });

  console.log('[QUEUE] Agent task queue initialized');
}

export async function enqueueAgentTask(
  agentName: AgentName,
  taskType: string,
  payload: Record<string, unknown> = {}
): Promise<string> {
  if (!agentQueue) {
    throw new Error('Agent queue not initialized. Call initAgentQueue first.');
  }

  const task: AgentTask = {
    id: crypto.randomUUID(),
    agentName,
    taskType,
    payload,
  };

  const job = await agentQueue.add(taskType, task, {
    attempts: 3,
    backoff: { type: 'exponential', delay: 2000 },
  });

  return job.id!;
}

export async function closeAgentQueue() {
  await agentWorker?.close();
  await agentQueue?.close();
}
