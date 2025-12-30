// 模态框组件
import { defineComponent } from 'https://unpkg.com/vue@3/dist/vue.esm-browser.js';

export default defineComponent({
    props: ['taskToDelete', 'selectedTasks', 'showDeleteModal', 'showBatchModal', 'currentBatchModal', 'showInfoModal', 'infoModalMessage'],
    emits: ['confirm-delete', 'confirm-batch-action', 'cancel-modal'],
    template: `
        <div>
            <!-- 信息提示弹框 -->
            <div 
                id="infoModal" 
                class="modal"
                :class="{ show: showInfoModal }"
                :style="{ display: showInfoModal ? 'block' : 'none' }"
            >
                <div class="modal-content">
                    <h3>提示</h3>
                    <p>{{ infoModalMessage }}</p>
                    <div class="modal-buttons">
                        <button id="okBtn" class="confirm-btn" @click="$emit('cancel-modal')">确定</button>
                    </div>
                </div>
            </div>
            
            <!-- 删除确认弹框 -->
            <div 
                id="deleteModal" 
                class="modal"
                :class="{ show: showDeleteModal }"
                :style="{ display: showDeleteModal ? 'block' : 'none' }"
            >
                <div class="modal-content">
                    <h3>确认删除</h3>
                    <p>确定要删除这个任务吗？</p>
                    <div class="modal-buttons">
                        <button id="cancelBtn" class="cancel-btn" @click="$emit('cancel-modal')">取消</button>
                        <button id="confirmBtn" class="confirm-btn" @click="$emit('confirm-delete')">删除</button>
                    </div>
                </div>
            </div>
            
            <!-- 批量删除确认弹框 -->
            <div 
                id="batchDeleteModal" 
                class="modal"
                :class="{ show: showBatchModal && currentBatchModal === 'delete' }"
                :style="{ display: showBatchModal && currentBatchModal === 'delete' ? 'block' : 'none' }"
            >
                <div class="modal-content">
                    <h3>批量删除确认</h3>
                    <p id="batchDeleteCount">确定要删除选中的 {{ selectedTasks.length }} 个任务吗？</p>
                    <div class="modal-buttons">
                        <button id="cancelBatchBtn" class="cancel-btn" @click="$emit('cancel-modal')">取消</button>
                        <button id="confirmBatchBtn" class="confirm-btn" @click="$emit('confirm-batch-action', 'delete')">批量删除</button>
                    </div>
                </div>
            </div>
            
            <!-- 批量完成确认弹框 -->
            <div 
                id="batchCompleteModal" 
                class="modal"
                :class="{ show: showBatchModal && currentBatchModal === 'complete' }"
                :style="{ display: showBatchModal && currentBatchModal === 'complete' ? 'block' : 'none' }"
            >
                <div class="modal-content">
                    <h3>批量完成确认</h3>
                    <p id="batchCompleteCount">确定要将选中的 {{ selectedTasks.length }} 个任务标记为已完成吗？</p>
                    <div class="modal-buttons">
                        <button id="cancelCompleteBtn" class="cancel-btn" @click="$emit('cancel-modal')">取消</button>
                        <button id="confirmCompleteBtn" class="confirm-btn" @click="$emit('confirm-batch-action', 'complete')">批量完成</button>
                    </div>
                </div>
            </div>
            
            <!-- 批量取消确认弹框 -->
            <div 
                id="batchCancelModal" 
                class="modal"
                :class="{ show: showBatchModal && currentBatchModal === 'cancel' }"
                :style="{ display: showBatchModal && currentBatchModal === 'cancel' ? 'block' : 'none' }"
            >
                <div class="modal-content">
                    <h3>批量取消确认</h3>
                    <p id="batchCancelCount">确定要将选中的 {{ selectedTasks.length }} 个任务标记为未完成吗？</p>
                    <div class="modal-buttons">
                        <button id="cancelCancelBtn" class="cancel-btn" @click="$emit('cancel-modal')">取消</button>
                        <button id="confirmCancelBtn" class="confirm-btn" @click="$emit('confirm-batch-action', 'cancel')">批量取消</button>
                    </div>
                </div>
            </div>
        </div>
    `
});