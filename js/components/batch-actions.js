// 批量操作组件
import { defineComponent, computed } from 'https://unpkg.com/vue@3/dist/vue.esm-browser.js';

export default defineComponent({
    props: ['selectedTasks', 'currentPageTasks'],
    emits: ['batch-complete', 'batch-cancel', 'batch-delete', 'toggle-select-all'],
    template: `
        <div 
            id="batchActionsContainer" 
            class="batch-actions-container"
            :style="{ display: hasSelected ? 'flex' : 'none' }"
        >
            <button 
                id="batchCompleteBtn" 
                class="batch-btn batch-complete-btn"
                @click="$emit('batch-complete')"
                :disabled="!hasSelected"
            >
                批量完成 ({{ selectedTasks.length }})
            </button>
            <button 
                id="batchCancelBtn" 
                class="batch-btn batch-cancel-btn"
                @click="$emit('batch-cancel')"
                :disabled="!hasSelected"
            >
                批量取消 ({{ selectedTasks.length }})
            </button>
            <button 
                id="batchDeleteBtn" 
                class="batch-btn batch-delete-btn"
                @click="$emit('batch-delete')"
                :disabled="!hasSelected"
            >
                批量删除 ({{ selectedTasks.length }})
            </button>
            <button 
                id="selectAllBtn" 
                class="batch-btn select-all-btn"
                @click="$emit('toggle-select-all')"
            >
                {{ isAllSelected ? '取消全选' : '全选' }}
            </button>
        </div>
    `,
    computed: {
        isAllSelected() {
            return this.currentPageTasks.length > 0 && this.selectedTasks.length === this.currentPageTasks.length;
        },
        hasSelected() {
            return this.selectedTasks.length > 0;
        }
    }
});