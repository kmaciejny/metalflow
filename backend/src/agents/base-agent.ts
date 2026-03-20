import type { AgentName, AgentTask, AgentResult } from './types.js';

export abstract class BaseAgent {
  abstract name: AgentName;
  abstract description: string;

  async handle(task: AgentTask): Promise<AgentResult> {
    console.log(`[${this.name.toUpperCase()}] Starting task: ${task.taskType}`);

    try {
      const result = await this.execute(task);
      console.log(`[${this.name.toUpperCase()}] Task completed: ${task.taskType}`);
      return result;
    } catch (err) {
      const error = err instanceof Error ? err.message : 'Unknown error';
      console.error(`[${this.name.toUpperCase()}] Task failed: ${task.taskType}`, error);
      return { success: false, error };
    }
  }

  abstract execute(task: AgentTask): Promise<AgentResult>;
}
