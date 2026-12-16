<template>
    <div class="prompt-fill-page">
        <header v-if="returnPath" class="prompt-fill-topbar">
            <button type="button" class="prompt-fill-back" @click="goBack">
                ← {{ $t('promptFill.back') }}
            </button>
            <span class="prompt-fill-topbar-title">{{ $t('promptFill.title') }}</span>
            <div class="prompt-fill-topbar-actions">
                <el-button size="small" @click="copyPrompt" :disabled="!finalPrompt">
                    {{ $t('promptFill.copy') }}
                </el-button>
                <el-button type="primary" size="small" :disabled="!finalPrompt" @click="applyAndReturn">
                    {{ $t('promptFill.applyAndReturn') }}
                </el-button>
            </div>
        </header>
        <div class="prompt-fill-container" :class="{ 'prompt-fill-container--with-bar': returnPath }">
            <!-- 三列布局 -->
            <div class="three-column-layout">
                <!-- 第一列：模板选择器 -->
                <div class="column template-column">
                    <div class="column-header">
                        <h3 class="column-title">{{ $t('promptFill.template') || '模板选择' }}</h3>
                    </div>
                    <div class="column-content">
                        <div class="template-radio-group">
                            <label v-for="template in templates" :key="template.id" class="template-radio">
                                <input type="radio" name="prompt-template" :value="template.id"
                                    v-model="selectedTemplateId" />
                                {{ getTemplateName(template) }}
                            </label>
                        </div>
                    </div>
                </div>

                <!-- 第二列：提示词词库 -->
                <div class="column banks-column">
                    <div class="column-header">
                        <h3 class="column-title">{{ $t('promptFill.banks') || '提示词词库' }}</h3>
                    </div>
                    <div class="column-content banks-display">
                        <el-collapse v-model="activeCategories" accordion>
                            <el-collapse-item 
                                v-for="category in sortedCategories" 
                                :key="category.id"
                                :name="category.id">
                                <template #title>
                                    <div class="collapse-title-wrapper">
                                        <i :class="getCategoryIcon(category.id)" class="category-icon"></i>
                                        <span class="category-title">{{ category.name }}</span>
                                        <span class="category-count">({{ getCategoryBanksCount(category.id) }})</span>
                                    </div>
                                </template>
                                <div class="category-content">
                                    <div 
                                        v-for="bank in getCategoryBanks(category.id)" 
                                        :key="bank.id"
                                        class="bank-item">
                                        <div class="bank-header">
                                            <span class="bank-label">{{ bank.label }}</span>
                                            <span class="bank-options-count">{{ bank.options.length }} 个选项</span>
                                        </div>
                                        <div class="bank-options">
                                            <el-tag
                                                v-for="(option, index) in bank.options"
                                                :key="index"
                                                :type="getTagType(category.id)"
                                                size="small"
                                                class="option-tag"
                                                :class="{ 'tag-selected': isOptionSelected(bank.id, option) }"
                                                @click="selectOption(bank.id, option)"
                                                effect="plain">
                                                {{ option }}
                                            </el-tag>
                                        </div>
                                    </div>
                                </div>
                            </el-collapse-item>
                        </el-collapse>
                    </div>
                </div>

                <!-- 第三列：完整提示词 -->
                <div class="column prompt-column">
                    <div class="column-header">
                        <h3 class="column-title">{{ $t('promptFill.finalPromptPreview') || '完整提示词' }}</h3>
                        <el-button 
                            v-if="finalPrompt"
                            type="text" 
                            size="small" 
                            @click="copyPrompt"
                            class="copy-btn">
                            <i class="el-icon-document-copy"></i> {{ $t('promptFill.copy') || '复制' }}
                        </el-button>
                    </div>
                    <div class="column-content prompt-content">
                        <div v-if="finalPrompt" class="prompt-text">{{ finalPrompt }}</div>
                        <div v-else class="prompt-empty">
                            <i class="el-icon-info"></i>
                            <p>{{ $t('promptFill.pleaseComplete') || '请选择模板并填写词库选项' }}</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<script>
import { INITIAL_BANKS, INITIAL_CATEGORIES } from '@/prompt-core/banks';
import { INITIAL_TEMPLATES_CONFIG } from '@/prompt-core/constants';
import { renderTemplate } from '@/prompt-core/parseTemplate';
import { ElMessage } from 'element-plus';
import {
    setPromptFillPending,
    resolvePromptFillReturnPath,
} from '@/utils/promptFillHandoff';

export default {
    name: 'PromptFill',
    data() {
        return {
            banks: INITIAL_BANKS,
            categories: INITIAL_CATEGORIES,
            templates: INITIAL_TEMPLATES_CONFIG,
            selectedTemplateId: 'complete-prompt',
            selections: {}, // { varKey: value }
            activeCategories: ''
        }
    },
    computed: {
        returnPath() {
            return resolvePromptFillReturnPath(this.$route.query.return);
        },
        // 排序后的分类（按照：人物 -> 动作 -> 物品 -> 地点 -> 画面 -> 其他）
        sortedCategories() {
            const categoryOrder = ['character', 'action', 'item', 'location', 'visual', 'other'];
            return categoryOrder.map(catId => {
                const cat = this.categories[catId];
                if (!cat || !this.getCategoryBanksCount(catId)) return null;
                return {
                    id: catId,
                    name: this.$t(`promptBanks.categories.${catId}`) || cat.label,
                    color: cat.color
                };
            }).filter(Boolean);
        },
        
        // 当前选中的模板
        selectedTemplate() {
            return this.templates.find(t => t.id === this.selectedTemplateId);
        },
        
        // 最终生成的提示词
        finalPrompt() {
            if (!this.selectedTemplate) return '';
            
            if (this.selectedTemplate.id === 'character-simple') {
                // 简单描述模式：只显示风格
                return this.selections.art_style || '';
            }
            
            // 完整提示词模式：使用模板渲染
            if (!this.selectedTemplate.content) return '';
            
            // 详细模板含“体型”“穿着”等固定词，跳过尚未选择的整段。
            const content = this.selectedTemplate.id === 'character-detail'
                ? this.selectedTemplate.content.split('，').filter(part => {
                    const key = part.match(/{{(\w+)}}/)?.[1];
                    return this.selections[key];
                }).join('，')
                : this.selectedTemplate.content;
            const rendered = renderTemplate(content, this.selections);
            
            // 如果渲染结果为空，返回提示信息
            if (!rendered || !rendered.trim()) {
                return '';
            }
            
            return rendered;
        }
    },
    watch: {
        selectedTemplateId: {
            immediate: true,
            handler() {
                this.activeCategories = this.sortedCategories[0]?.id || '';
            }
        }
    },
    methods: {
        goBack() {
            if (this.returnPath) {
                this.$router.push(this.returnPath);
            } else {
                this.$router.back();
            }
        },
        applyAndReturn() {
            if (!this.finalPrompt) {
                ElMessage.warning(this.$t('promptFill.pleaseComplete'));
                return;
            }
            if (!this.returnPath) {
                this.copyPrompt();
                return;
            }
            setPromptFillPending(this.finalPrompt);
            this.$router.push(this.returnPath);
            ElMessage.success(this.$t('promptFill.appliedReturning'));
        },
        // 获取模板名称
        getTemplateName(template) {
            if (template.id === 'character-detail') {
                return this.$t('promptBanks.templates.characterDetail') || '详细描述';
            } else if (template.id === 'character-simple') {
                return this.$t('promptBanks.templates.characterSimple') || '简单描述';
            }
            if (template.id === 'complete-prompt' && this.$i18n.locale === 'en') return 'Full prompt';
            return template.name || template.id;
        },
        
        // 选择选项
        selectOption(bankId, option) {
            // 切换选择状态
            if (this.selections[bankId] === option) {
                // 如果已选中，取消选择
                this.selections[bankId] = '';
            } else {
                // 选中新选项
                this.selections[bankId] = option;
            }
        },
        
        // 检查选项是否被选中
        isOptionSelected(bankId, option) {
            return this.selections[bankId] === option;
        },
        
        // 复制提示词
        copyPrompt() {
            if (this.finalPrompt) {
                const textarea = document.createElement('textarea');
                textarea.value = this.finalPrompt;
                document.body.appendChild(textarea);
                textarea.select();
                document.execCommand('copy');
                document.body.removeChild(textarea);
                ElMessage.success(this.$t('promptFill.copiedToClipboard') || '已复制到剪贴板');
            }
        },
        
        // 获取分类下的所有词库
        getCategoryBanks(categoryId) {
            const banks = [];
            if (!this.banks || typeof this.banks !== 'object') {
                console.warn('Banks data is not valid:', this.banks);
                return banks;
            }
            
            Object.keys(this.banks).forEach(bankId => {
                if (this.selectedTemplateId === 'character-simple' && bankId !== 'art_style') return;
                if (this.selectedTemplateId === 'character-detail' && !this.selectedTemplate.content.includes('{{' + bankId + '}}')) return;
                const bank = this.banks[bankId];
                // 确保 bank 存在且有 category 属性
                if (bank && typeof bank === 'object' && bank.category === categoryId) {
                    banks.push({
                        id: bankId,
                        label: bank.label || bankId,
                        options: Array.isArray(bank.options) ? bank.options : []
                    });
                }
            });
            
            // 对于 character 类别，按人物建模顺序排序：主体对象 -> 其他特征 -> 配饰
            if (categoryId === 'character') {
                const orderMap = {
                    'role': 1,              // 主体对象 - 最先
                    'expressions': 2,       // 表情
                    'body_type': 3,         // 体型
                    'pose': 4,              // 姿态
                    'hair_style': 5,        // 发型
                    'hair_color': 6,        // 发色
                    'character_companion': 7, // 合影角色
                    'character_traits': 8,  // 角色特点
                    'accessories': 9        // 配饰 - 最后
                };
                return banks.sort((a, b) => {
                    const orderA = orderMap[a.id] || 99;
                    const orderB = orderMap[b.id] || 99;
                    return orderA - orderB;
                });
            }
            
            // 对于 item 类别，按物品类型排序：服饰 -> 包袋 -> 物品
            if (categoryId === 'item') {
                const orderMap = {
                    'clothing': 1,          // 人物服饰
                    'clothing_male': 2,     // 男性服饰
                    'clothing_female': 3,   // 女性服饰
                    'bag_content': 4,       // 随身包袋
                    'cosmetics': 5,         // 随身物品
                    'private_items': 6      // 个人物品
                };
                return banks.sort((a, b) => {
                    const orderA = orderMap[a.id] || 99;
                    const orderB = orderMap[b.id] || 99;
                    return orderA - orderB;
                });
            }
            
            // 其他类别按 id 排序
            return banks.sort((a, b) => a.id.localeCompare(b.id));
        },
        
        // 获取分类下的词库数量
        getCategoryBanksCount(categoryId) {
            return this.getCategoryBanks(categoryId).length;
        },
        
        
        // 获取分类图标
        getCategoryIcon(categoryId) {
            const iconMap = {
                character: 'el-icon-user',
                item: 'el-icon-shopping-bag-1',
                visual: 'el-icon-picture',
                action: 'el-icon-video-play',
                location: 'el-icon-location',
                other: 'el-icon-more'
            };
            return iconMap[categoryId] || 'el-icon-more';
        },
        
        // 获取标签类型（根据分类返回不同的颜色类型）
        getTagType(categoryId) {
            const typeMap = {
                character: 'primary',
                item: 'warning',
                visual: 'success',
                action: 'danger',
                location: 'info',
                other: 'info'
            };
            return typeMap[categoryId] || 'info';
        }
    }
}
</script>

<style scoped>
.prompt-fill-page {
    height: calc(100dvh - var(--ks-header-height) - 40px);
    box-sizing: border-box;
    --el-color-primary: var(--ks-primary);
    background-color: var(--ks-panel);
    padding: 24px;
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.prompt-fill-topbar {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 10px 14px;
    background: #fff;
    border-radius: 12px;
    border: var(--ks-line);
    box-shadow: var(--ks-shadow-sm);
    flex-shrink: 0;
}

.prompt-fill-back {
    border: none;
    background: none;
    color: var(--ks-primary-hover);
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    padding: 4px 0;
    white-space: nowrap;
}

.prompt-fill-back:hover {
    color: #6d5694;
}

.prompt-fill-topbar-title {
    font-size: 14px;
    font-weight: 700;
    color: var(--ks-ink);
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.prompt-fill-topbar-actions {
    display: flex;
    gap: 8px;
    flex-shrink: 0;
}

.prompt-fill-container {
    max-width: 100%;
    margin: 0 auto;
    width: 100%;
    min-width: 0;
    flex: 1;
    min-height: 0;
}

.three-column-layout {
    display: grid;
    grid-template-columns: minmax(200px, 1fr) minmax(0, 2fr) minmax(250px, 1fr);
    counter-reset: step;
    gap: 16px;
    height: 100%;
}

.column {
    background-color: #fff;
    border-radius: 12px;
    border: var(--ks-line);
    box-shadow: var(--ks-shadow-sm);
    min-width: 0;
    min-height: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
}

.column-header {
    padding: 16px 20px;
    border-bottom: var(--ks-line);
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-shrink: 0;
    background-color: var(--ks-panel);
}

.template-column .column-header { background: var(--ks-yellow); }
.banks-column .column-header { background: #dff9ed; }
.prompt-column .column-header { background: var(--ks-primary-light-8); }
.column-title::before {
    counter-increment: step;
    content: counter(step, decimal-leading-zero);
    display: inline-block;
    font-size: 13px;
    padding: 3px 6px;
    margin-right: 10px;
    background: white;
    border: var(--ks-line);
    border-radius: 8px;
}

.column-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--ks-ink);
    margin: 0;
}

.copy-btn {
    padding: 4px 8px;
}

.column-content {
    flex: 1;
    overflow-y: auto;
    overflow-x: hidden;
    padding: 16px;
    min-height: 0;
}

/* 模板选择器列 */
.template-radio-group {
    display: flex;
    flex-direction: column;
    gap: 12px;
    width: 100%;
}

.template-radio {
    display: flex;
    align-items: center;
    gap: 10px;
    margin: 0;
    padding: 12px;
    border: 1px solid #e4e7ed;
    border-radius: 8px;
    transition: all 0.3s;
    cursor: pointer;
}

.template-radio:hover, .template-radio:has(:checked) {
    background: var(--ks-primary-soft);
    border-color: var(--ks-primary);
    color: var(--ks-primary-hover);
}
.template-radio input { accent-color: var(--ks-primary); }

.template-preview {
    margin-top: 20px;
    padding: 16px;
    background-color: var(--ks-panel);
    border-radius: 8px;
    border: 1px solid #e4e7ed;
}

.template-preview-label {
    font-size: 13px;
    font-weight: 600;
    color: #606266;
    margin-bottom: 8px;
}

.template-preview-text {
    font-size: 13px;
    color: var(--ks-muted);
    line-height: 1.6;
    word-break: break-word;
}

/* 词库列 */
.banks-column {
    min-width: 0;
}

.banks-display {
    width: 100%;
}

.banks-display :deep(.el-collapse) {
    border: none;
}

.banks-display :deep(.el-collapse-item) {
    margin-bottom: 16px;
    border: 1px solid #e4e7ed;
    border-radius: 8px;
    overflow: hidden;
    background-color: #fafafa;
}

.banks-display :deep(.el-collapse-item__header) {
    padding: 12px 16px;
    background-color: var(--ks-panel);
    border-bottom: var(--ks-line);
    height: auto;
    min-height: 44px;
    line-height: 1.5;
    flex-shrink: 0;
}

.banks-display :deep(.el-collapse-item__header:hover) {
    background-color: #ecf5ff;
}

.banks-display :deep(.el-collapse-item__header.is-active) {
    border-bottom-color: #ebeef5;
}

.banks-display :deep(.el-collapse-item__wrap) {
    border-bottom: none;
    background-color: #fff;
}

.banks-display :deep(.el-collapse-item__content) {
    padding: 0;
}

.collapse-title-wrapper {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    flex: 1;
}

.category-icon {
    font-size: 16px;
    color: var(--ks-primary);
}

.category-title {
    font-size: 14px;
    font-weight: 600;
    color: var(--ks-ink);
}

.category-count {
    font-size: 12px;
    color: var(--ks-muted);
    font-weight: normal;
}

.category-content {
    padding: 16px;
}

.bank-item {
    margin-bottom: 16px;
    padding: 12px;
    background-color: #fff;
    border-radius: 6px;
    border: 1px solid #e4e7ed;
}

.bank-item:last-child {
    margin-bottom: 0;
}

.bank-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 10px;
}

.bank-label {
    font-size: 13px;
    font-weight: 600;
    color: #606266;
}

.bank-options-count {
    font-size: 11px;
    color: var(--ks-muted);
}

.bank-options {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
}

.option-tag.el-tag {
    color: var(--ks-primary-hover);
    border-color: var(--ks-primary-light-7);
    background: var(--ks-primary-soft);
    height: auto;
    min-height: 32px;
    padding: 6px 10px;
    border-radius: 9px;
    cursor: pointer;
    transition: all 0.2s;
    margin: 0;
}

.option-tag:hover {
    transform: translateY(-2px);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.option-tag.tag-selected {
    background: var(--ks-primary);
    color: white;
    border-color: var(--ks-primary-hover);
    font-weight: 600;
}

.prompt-content {
    display: flex;
    flex-direction: column;
}

.prompt-text {
    font-size: 14px;
    line-height: 1.8;
    color: var(--ks-ink);
    word-break: break-word;
    white-space: pre-wrap;
    padding: 16px;
    background-color: #fafafa;
    border-radius: 8px;
    border: 1px solid #e4e7ed;
    min-height: 200px;
}

.prompt-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 60px 20px;
    color: var(--ks-muted);
    text-align: center;
    min-height: 200px;
}

.prompt-empty i {
    font-size: 48px;
    margin-bottom: 16px;
    color: #c0c4cc;
}

.prompt-empty p {
    font-size: 14px;
    margin: 0;
}

/* 滚动条样式 */
.column-content::-webkit-scrollbar {
    width: 6px;
}

.column-content::-webkit-scrollbar-track {
    background: #f1f1f1;
    border-radius: 3px;
}

.column-content::-webkit-scrollbar-thumb {
    background: #c1c1c1;
    border-radius: 3px;
}

.column-content::-webkit-scrollbar-thumb:hover {
    background: #a8a8a8;
}

/* Responsive */
@media (max-width: 960px) {
    .prompt-fill-page { height: auto; padding-bottom: 76px; }
    .three-column-layout {
        grid-template-columns: 1fr;
        grid-template-rows: auto auto auto;
        height: auto;
    }
    
    .column {
        height: auto;
        max-height: 400px;
    }
    
    .prompt-column {
        max-height: 300px;
    }
}

@media (max-width: 768px) {
    .prompt-fill-page {
        padding: 16px 16px 80px;
    }

    .prompt-fill-topbar {
        flex-wrap: wrap;
        padding: 10px 12px;
    }

    .prompt-fill-topbar-title {
        order: -1;
        width: 100%;
        margin-bottom: 4px;
    }

    .prompt-fill-topbar-actions {
        max-width: 100%;
        flex-wrap: wrap;
        margin-left: auto;
    }
    
    .prompt-fill-container {
        height: auto;
    }



    .three-column-layout {
        grid-template-columns: minmax(0, 1fr);
    }

    .column {
        min-width: 0;
    }
    
    .column-header {
        padding: 12px 16px;
    }
    
    .column-content {
        padding: 12px;
    }
}
</style>
