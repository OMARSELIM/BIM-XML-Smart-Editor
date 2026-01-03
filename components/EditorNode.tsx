import React, { useState, useCallback } from 'react';
import { XmlNode } from '../types';
import { ChevronRight, ChevronDown, Plus, Trash2, Tag, Type } from 'lucide-react';

interface EditorNodeProps {
  node: XmlNode;
  onUpdate: (updatedNode: XmlNode) => void;
  onDelete: () => void;
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export const EditorNode: React.FC<EditorNodeProps> = ({ 
  node, 
  onUpdate, 
  onDelete,
  selectedId,
  onSelect
}) => {
  const [isHovered, setIsHovered] = useState(false);

  const toggleOpen = (e: React.MouseEvent) => {
    e.stopPropagation();
    onUpdate({ ...node, isOpen: !node.isOpen });
  };

  const updateAttribute = (index: number, key: string, value: string) => {
    const newAttrs = [...node.attributes];
    newAttrs[index] = { name: key, value };
    onUpdate({ ...node, attributes: newAttrs });
  };

  const removeAttribute = (index: number) => {
    const newAttrs = node.attributes.filter((_, i) => i !== index);
    onUpdate({ ...node, attributes: newAttrs });
  };

  const addAttribute = () => {
    onUpdate({
      ...node,
      attributes: [...node.attributes, { name: 'new_attr', value: 'value' }]
    });
  };

  const updateContent = (newContent: string) => {
    onUpdate({ ...node, content: newContent });
  };

  const handleChildUpdate = (index: number, updatedChild: XmlNode) => {
    const newChildren = [...node.children];
    newChildren[index] = updatedChild;
    onUpdate({ ...node, children: newChildren });
  };

  const handleChildDelete = (index: number) => {
    const newChildren = node.children.filter((_, i) => i !== index);
    onUpdate({ ...node, children: newChildren });
  };

  const isSelected = selectedId === node.id;
  const isMatch = node.isMatch;

  return (
    <div className="flex flex-col select-none">
      {/* Node Header Row */}
      <div 
        className={`
          flex items-center py-1 px-2 rounded cursor-pointer transition-colors border-l-2
          ${isSelected ? 'bg-bim-900/50 border-bim-500' : 'border-transparent hover:bg-dark-panel'}
          ${isMatch ? 'bg-yellow-900/30' : ''}
        `}
        style={{ paddingLeft: `${Math.max(node.depth * 20, 8)}px` }}
        onClick={(e) => {
            e.stopPropagation();
            onSelect(node.id);
        }}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {/* Expand/Collapse Toggle */}
        <div onClick={toggleOpen} className="mr-1 text-gray-400 hover:text-white p-1">
          {node.children.length > 0 ? (
            node.isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />
          ) : (
            <div className="w-[14px]" />
          )}
        </div>

        {/* Tag Name */}
        <div className="flex items-center flex-1 overflow-hidden">
          <Tag size={14} className="text-bim-500 mr-2 flex-shrink-0" />
          <input 
            className="bg-transparent text-bim-100 font-mono font-bold focus:outline-none focus:bg-black/20 rounded px-1 min-w-[50px]"
            value={node.tagName}
            onChange={(e) => onUpdate({ ...node, tagName: e.target.value })}
            onClick={(e) => e.stopPropagation()}
          />
          
          {/* Inline Attribute Preview (if collapsed) */}
          {!node.isOpen && node.attributes.length > 0 && (
             <span className="ml-2 text-gray-500 text-sm truncate font-mono">
               {node.attributes.map(a => `@${a.name}="${a.value}"`).join(' ')}
             </span>
          )}
        </div>

        {/* Actions */}
        {isHovered && (
            <button 
                onClick={(e) => { e.stopPropagation(); onDelete(); }}
                className="text-red-400 hover:text-red-300 p-1"
                title="Delete Node"
            >
                <Trash2 size={14} />
            </button>
        )}
      </div>

      {/* Expanded Content */}
      {node.isOpen && (
        <div className="flex flex-col">
          {/* Attributes Section */}
          {(node.attributes.length > 0 || isSelected) && (
             <div className="pl-8 pr-2 py-1 bg-black/10 border-l border-white/5 ml-[calc(node.depth*20px+10px)]">
                {node.attributes.map((attr, idx) => (
                    <div key={idx} className="flex items-center gap-2 mb-1 last:mb-0 group">
                        <span className="text-purple-400 text-xs font-mono">@</span>
                        <input 
                            className="bg-transparent text-purple-300 text-sm font-mono focus:bg-white/5 rounded px-1 w-24 border-b border-transparent focus:border-purple-500 outline-none"
                            value={attr.name}
                            onChange={(e) => updateAttribute(idx, e.target.value, attr.value)}
                        />
                        <span className="text-gray-500">=</span>
                        <input 
                            className="bg-transparent text-green-300 text-sm font-mono flex-1 focus:bg-white/5 rounded px-1 border-b border-transparent focus:border-green-500 outline-none"
                            value={attr.value}
                            onChange={(e) => updateAttribute(idx, attr.name, e.target.value)}
                        />
                         <button 
                            onClick={() => removeAttribute(idx)}
                            className="opacity-0 group-hover:opacity-100 text-gray-500 hover:text-red-400"
                        >
                            <Trash2 size={12} />
                        </button>
                    </div>
                ))}
                {isSelected && (
                    <button 
                        onClick={addAttribute}
                        className="text-xs text-bim-500 hover:text-bim-400 flex items-center mt-1"
                    >
                        <Plus size={12} className="mr-1" /> Add Attribute
                    </button>
                )}
             </div>
          )}

          {/* Text Content */}
          {node.content !== null && (
             <div className="pl-8 pr-2 py-1 ml-[calc(node.depth*20px+10px)] flex items-start gap-2">
                 <Type size={14} className="text-gray-500 mt-1 flex-shrink-0" />
                 <textarea 
                    className="w-full bg-transparent text-gray-300 text-sm font-mono focus:bg-white/5 rounded p-1 resize-y min-h-[1.5rem] outline-none border border-transparent focus:border-gray-600"
                    value={node.content}
                    onChange={(e) => updateContent(e.target.value)}
                    rows={1}
                 />
             </div>
          )}

          {/* Children Recursion */}
          {node.children.map((child, index) => (
            <EditorNode 
                key={child.id}
                node={child}
                onUpdate={(updatedChild) => handleChildUpdate(index, updatedChild)}
                onDelete={() => handleChildDelete(index)}
                selectedId={selectedId}
                onSelect={onSelect}
            />
          ))}
        </div>
      )}
    </div>
  );
};