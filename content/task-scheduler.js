/**
 * Task Scheduler
 * Priority queue for progressive enhancement
 * Schedules transformation tasks based on priority and browser idle time
 */

class TaskScheduler {
  constructor(config = {}) {
    this.maxIdleDeadline = config.maxIdleDeadline || 50; // Max ms to spend per idle callback
    this.idleTimeout = config.idleTimeout || 2000; // Fallback timeout for requestIdleCallback

    // Priority levels
    this.PRIORITY = {
      CRITICAL: 0,  // Must run immediately (visible content)
      HIGH: 1,      // Should run soon (near viewport)
      NORMAL: 2,    // Can wait (off-screen but important)
      LOW: 3,       // Run when idle (non-essential enhancements)
      IDLE: 4       // Only when completely idle
    };

    // Task queues by priority
    this.queues = {
      [this.PRIORITY.CRITICAL]: [],
      [this.PRIORITY.HIGH]: [],
      [this.PRIORITY.NORMAL]: [],
      [this.PRIORITY.LOW]: [],
      [this.PRIORITY.IDLE]: []
    };

    this.isProcessing = false;
    this.idleCallbackId = null;
    this.taskCount = 0;
    this.completedCount = 0;

    console.log('ReadLens: TaskScheduler initialized');
  }

  /**
   * Add a task to the queue
   * @param {Function} task - Task function to execute
   * @param {number} priority - Priority level (0-4)
   * @param {Object} metadata - Optional metadata about the task
   * @returns {number} Task ID
   */
  addTask(task, priority = this.PRIORITY.NORMAL, metadata = {}) {
    if (typeof task !== 'function') {
      console.warn('ReadLens: Task must be a function');
      return -1;
    }

    const taskId = this.taskCount++;
    const taskItem = {
      id: taskId,
      task,
      priority,
      metadata,
      addedAt: Date.now()
    };

    this.queues[priority].push(taskItem);

    // Start processing if not already running
    if (!this.isProcessing) {
      this.processNextTask();
    }

    return taskId;
  }

  /**
   * Add multiple tasks at once
   * @param {Array<Object>} tasks - Array of {task, priority, metadata}
   */
  addTasks(tasks) {
    const ids = [];
    for (const { task, priority, metadata } of tasks) {
      const id = this.addTask(task, priority || this.PRIORITY.NORMAL, metadata);
      ids.push(id);
    }
    return ids;
  }

  /**
   * Process next task from highest priority queue
   */
  async processNextTask() {
    if (this.isProcessing) return;

    this.isProcessing = true;

    try {
      // Find highest priority non-empty queue
      for (let priority = this.PRIORITY.CRITICAL; priority <= this.PRIORITY.IDLE; priority++) {
        const queue = this.queues[priority];

        if (queue.length > 0) {
          const taskItem = queue.shift();

          // Execute based on priority
          if (priority <= this.PRIORITY.HIGH) {
            // Critical and high priority: run immediately
            await this.executeTask(taskItem);
            this.isProcessing = false;
            this.processNextTask(); // Continue immediately
          } else {
            // Normal, low, and idle priority: use requestIdleCallback
            this.scheduleIdleTask(taskItem);
            return; // Will continue when idle callback fires
          }

          return;
        }
      }

      // No more tasks
      this.isProcessing = false;

    } catch (error) {
      console.error('ReadLens: Error processing task:', error);
      this.isProcessing = false;
      this.processNextTask(); // Continue with next task
    }
  }

  /**
   * Execute a task
   * @param {Object} taskItem
   */
  async executeTask(taskItem) {
    const startTime = performance.now();

    try {
      await taskItem.task();
      this.completedCount++;

      const duration = performance.now() - startTime;

      if (duration > 50) {
        console.warn(`ReadLens: Long task (${duration.toFixed(2)}ms):`, taskItem.metadata);
      }

    } catch (error) {
      console.error('ReadLens: Task execution error:', error, taskItem.metadata);
    }
  }

  /**
   * Schedule task to run during idle time
   * @param {Object} taskItem
   */
  scheduleIdleTask(taskItem) {
    this.idleCallbackId = requestIdleCallback(
      async (deadline) => {
        // Execute task
        await this.executeTask(taskItem);

        // If we have time left and more tasks, continue
        if (deadline.timeRemaining() > this.maxIdleDeadline && this.hasTasksRemaining()) {
          this.isProcessing = false;
          this.processNextTask();
        } else {
          // Schedule next batch
          this.isProcessing = false;
          if (this.hasTasksRemaining()) {
            this.processNextTask();
          }
        }
      },
      { timeout: this.idleTimeout }
    );
  }

  /**
   * Check if there are any tasks remaining
   * @returns {boolean}
   */
  hasTasksRemaining() {
    for (let priority = this.PRIORITY.CRITICAL; priority <= this.PRIORITY.IDLE; priority++) {
      if (this.queues[priority].length > 0) {
        return true;
      }
    }
    return false;
  }

  /**
   * Get count of pending tasks by priority
   * @returns {Object}
   */
  getPendingCounts() {
    const counts = {};
    for (let priority = this.PRIORITY.CRITICAL; priority <= this.PRIORITY.IDLE; priority++) {
      counts[priority] = this.queues[priority].length;
    }
    return counts;
  }

  /**
   * Get total pending tasks
   * @returns {number}
   */
  getTotalPending() {
    let total = 0;
    for (let priority = this.PRIORITY.CRITICAL; priority <= this.PRIORITY.IDLE; priority++) {
      total += this.queues[priority].length;
    }
    return total;
  }

  /**
   * Get statistics
   * @returns {Object}
   */
  getStats() {
    return {
      total: this.taskCount,
      completed: this.completedCount,
      pending: this.getTotalPending(),
      pendingByPriority: this.getPendingCounts(),
      isProcessing: this.isProcessing
    };
  }

  /**
   * Log statistics
   */
  logStats() {
    console.log('ReadLens Task Scheduler Stats:', this.getStats());
  }

  /**
   * Clear all pending tasks
   */
  clearAll() {
    for (let priority = this.PRIORITY.CRITICAL; priority <= this.PRIORITY.IDLE; priority++) {
      this.queues[priority] = [];
    }

    if (this.idleCallbackId) {
      cancelIdleCallback(this.idleCallbackId);
      this.idleCallbackId = null;
    }

    this.isProcessing = false;
    console.log('ReadLens: All tasks cleared');
  }

  /**
   * Clear tasks of a specific priority
   * @param {number} priority
   */
  clearPriority(priority) {
    this.queues[priority] = [];
  }

  /**
   * Wait for all pending tasks to complete
   * @returns {Promise}
   */
  async waitForCompletion() {
    return new Promise((resolve) => {
      const checkInterval = setInterval(() => {
        if (!this.hasTasksRemaining() && !this.isProcessing) {
          clearInterval(checkInterval);
          resolve();
        }
      }, 100);

      // Timeout after 30 seconds
      setTimeout(() => {
        clearInterval(checkInterval);
        console.warn('ReadLens: Task completion timeout');
        resolve();
      }, 30000);
    });
  }

  /**
   * Destroy scheduler
   */
  destroy() {
    this.clearAll();
    this.taskCount = 0;
    this.completedCount = 0;
    console.log('ReadLens: TaskScheduler destroyed');
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = TaskScheduler;
}
