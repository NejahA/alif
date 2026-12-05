import React, { useState, useEffect } from 'react';
import type { CelestialNode, NodeCategory, SubTask } from '../types';
import { X, Volume2, Link as LinkIcon, Trash2, CheckCircle2, CheckSquare, Square, Plus } from 'lucide-react';
import { audio } from '../audio/AudioEngine';
import confetti from 'canvas-confetti';

interface NodeDrawerProps {
  node: CelestialNode | null;
  allNodes: CelestialNode[];
  onClose: () => void;
  onUpdateNode: (updated: CelestialNode) => void;
  onDeleteNode: (id: string) => void;
}

export const NodeDrawer: React.FC<NodeDrawerProps> = ({
  node,
  allNodes,
  onClose,
  onUpdateNode,
  onDeleteNode
}) => {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [frequency, setFrequency] = useState(432);
  const [category, setCategory] = useState<NodeCategory>('concept');
  const [selectedConnection, setSelectedConnection] = useState<string>('');
  const [newSubtaskText, setNewSubtaskText] = useState('');

  useEffect(() => {
    if (node) {
      setTitle(node.title);
      setContent(node.content);
      setFrequency(node.frequency);
      setCategory(node.category);
    }
  }, [node]);

  if (!node) return null;

  const handleSave = () => {
    onUpdateNode({
      ...node,
      title,
      content,
      frequency,
      category
    });
  };

  const handleTestChime = () => {
    audio.playCelestialChime(frequency);
  };

  const handleAddConnection = () => {
    if (!selectedConnection || node.connections.includes(selectedConnection)) return;
    const updatedConnections = [...node.connections, selectedConnection];
    onUpdateNode({
      ...node,
      connections: updatedConnections
    });
    setSelectedConnection('');
    audio.playCelestialChime(frequency + 100);
  };

  const handleRemoveConnection = (targetId: string) => {
    const updatedConnections = node.connections.filter(id => id !== targetId);
    onUpdateNode({
      ...node,
      connections: updatedConnections
    });
  };

  const handleCompleteQuest = () => {
    const newStatus = node.status === 'completed' ? 'active' : 'completed';
    onUpdateNode({
      ...node,
      status: newStatus
    });
    if (newStatus === 'completed') {
      confetti({ particleCount: 60, spread: 60, origin: { y: 0.7 } });
      audio.playResonanceChord();
    }
  };

  // Subtask management
  const handleAddSubtask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubtaskText.trim()) return;

    const newSubtask: SubTask = {
      id: `task-${Date.now()}`,
      text: newSubtaskText.trim(),
      done: false
    };

    const updated = {
      ...node,
      subtasks: [...(node.subtasks || []), newSubtask]
    };

    onUpdateNode(updated);
    setNewSubtaskText('');
    audio.playCelestialChime(frequency + 50);
  };

  const handleToggleSubtask = (taskId: string) => {
    const updatedSubtasks = (node.subtasks || []).map(task =>
      task.id === taskId ? { ...task, done: !task.done } : task
    );

    const toggledItem = updatedSubtasks.find(t => t.id === taskId);
    if (toggledItem?.done) {
      audio.playCelestialChime(659.25);
    }

    onUpdateNode({
      ...node,
      subtasks: updatedSubtasks
    });
  };

  const handleDeleteSubtask = (taskId: string) => {
    const updatedSubtasks = (node.subtasks || []).filter(task => task.id !== taskId);
    onUpdateNode({
      ...node,
      subtasks: updatedSubtasks
    });
  };

  const availableToConnect = allNodes.filter(
    n => n.id !== node.id && !node.connections.includes(n.id)
  );

  const subtasks = node.subtasks || [];
  const completedSubtasksCount = subtasks.filter(t => t.done).length;

  // Star tier calculation
  const isPulsar = completedSubtasksCount >= 2 || node.content.length > 250;
  const isRadiant = node.connections.length >= 2 || completedSubtasksCount >= 1;
  const tierName = isPulsar ? 'Pulsar Class' : isRadiant ? 'Radiant Star' : 'Proto-Star';

  return (
    <div className="absolute right-0 top-0 bottom-0 w-96 glass-panel border-l border-white/10 p-6 flex flex-col gap-4 z-40 shadow-2xl backdrop-blur-2xl transition-all overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div
            className="w-3.5 h-3.5 rounded-full shadow-lg"
            style={{ backgroundColor: node.color }}
          />
          <span className="text-xs uppercase tracking-widest text-slate-400 font-mono">
            {category} • {tierName}
          </span>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Title Input */}
      <div>
        <label className="text-[11px] text-slate-400 uppercase font-mono tracking-wider block mb-1">
          Node Identity
        </label>
        <input
          type="text"
          value={title}
          onChange={e => setTitle(e.target.value)}
          onBlur={handleSave}
          className="w-full bg-slate-900/60 border border-white/10 rounded-xl px-3 py-2 text-white font-semibold text-base focus:outline-none focus:border-sky-500/60 transition"
        />
      </div>

      {/* Frequency Resonator */}
      <div className="bg-white/5 rounded-xl p-3 border border-white/5 flex flex-col gap-2">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-300 font-medium flex items-center gap-1.5">
            <Volume2 className="w-3.5 h-3.5 text-sky-400" /> Resonant Pitch
          </span>
          <span className="font-mono text-sky-300 font-bold">{frequency} Hz</span>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="range"
            min={180}
            max={880}
            step={5}
            value={frequency}
            onChange={e => setFrequency(Number(e.target.value))}
            onMouseUp={handleTestChime}
            onTouchEnd={handleTestChime}
            className="w-full accent-sky-400 cursor-pointer"
          />
          <button
            onClick={handleTestChime}
            className="px-2 py-1 bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 text-[11px] rounded-lg border border-sky-500/30 font-mono transition"
          >
            Chime
          </button>
        </div>
      </div>

      {/* Quest Completion toggle if quest or artifact */}
      {(node.category === 'quest' || node.category === 'artifact') && (
        <button
          onClick={handleCompleteQuest}
          className={`flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-semibold border transition ${
            node.status === 'completed'
              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
              : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          {node.status === 'completed' ? 'Quest Completed' : 'Mark Quest Accomplished'}
        </button>
      )}

      {/* Subtasks / Checklist Matrix */}
      <div className="flex flex-col gap-2 bg-slate-900/40 p-3 rounded-xl border border-white/5">
        <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono uppercase">
          <span>Sub-Missions ({completedSubtasksCount}/{subtasks.length})</span>
          {subtasks.length > 0 && completedSubtasksCount === subtasks.length && (
            <span className="text-emerald-400 font-bold">ALL DONE</span>
          )}
        </div>

        {/* Existing Subtasks */}
        <div className="flex flex-col gap-1.5 max-h-32 overflow-y-auto">
          {subtasks.map(task => (
            <div
              key={task.id}
              className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 transition"
            >
              <button
                onClick={() => handleToggleSubtask(task.id)}
                className="flex items-center gap-2 text-xs text-left flex-1"
              >
                {task.done ? (
                  <CheckSquare className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                ) : (
                  <Square className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                )}
                <span className={task.done ? 'line-through text-slate-500' : 'text-slate-200'}>
                  {task.text}
                </span>
              </button>
              <button
                onClick={() => handleDeleteSubtask(task.id)}
                className="text-slate-500 hover:text-red-400 text-xs px-1"
              >
                ×
              </button>
            </div>
          ))}
        </div>

        {/* Add Subtask Input */}
        <form onSubmit={handleAddSubtask} className="flex gap-2 mt-1">
          <input
            type="text"
            value={newSubtaskText}
            onChange={e => setNewSubtaskText(e.target.value)}
            placeholder="Add sub-task or objective..."
            className="flex-1 bg-slate-950/60 border border-white/10 rounded-lg px-2.5 py-1 text-xs text-white placeholder-slate-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!newSubtaskText.trim()}
            className="px-2.5 py-1 bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 text-xs rounded-lg border border-sky-500/30 disabled:opacity-50"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>

      {/* Content / Markdown Field */}
      <div className="flex flex-col min-h-0 flex-1">
        <label className="text-[11px] text-slate-400 uppercase font-mono tracking-wider block mb-1">
          Lore & Chronicle Notes ({content.length} chars)
        </label>
        <textarea
          rows={5}
          value={content}
          onChange={e => setContent(e.target.value)}
          onBlur={handleSave}
          placeholder="Document the lore, mission notes, or insight..."
          className="w-full flex-1 min-h-[100px] bg-slate-900/60 border border-white/10 rounded-xl p-3 text-slate-200 text-sm font-sans resize-none focus:outline-none focus:border-sky-500/60 transition leading-relaxed"
        />
      </div>

      {/* Gravitational Grav-Tethers / Connections */}
      <div>
        <label className="text-[11px] text-slate-400 uppercase font-mono tracking-wider flex items-center gap-1.5 mb-2">
          <LinkIcon className="w-3.5 h-3.5 text-purple-400" /> Gravitational Tethers ({node.connections.length})
        </label>
        <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto mb-2">
          {node.connections.map(targetId => {
            const target = allNodes.find(n => n.id === targetId);
            return (
              <span
                key={targetId}
                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-white/5 border border-white/10 text-xs text-slate-300"
              >
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: target?.color || '#94a3b8' }} />
                <span className="truncate max-w-[100px]">{target?.title || targetId}</span>
                <button
                  onClick={() => handleRemoveConnection(targetId)}
                  className="hover:text-red-400 text-slate-500 ml-0.5"
                >
                  ×
                </button>
              </span>
            );
          })}
        </div>

        {availableToConnect.length > 0 && (
          <div className="flex gap-2">
            <select
              value={selectedConnection}
              onChange={e => setSelectedConnection(e.target.value)}
              className="flex-1 bg-slate-900/80 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-slate-300 focus:outline-none"
            >
              <option value="">Select node to tether...</option>
              {availableToConnect.map(n => (
                <option key={n.id} value={n.id}>
                  {n.title} ({n.category})
                </option>
              ))}
            </select>
            <button
              onClick={handleAddConnection}
              disabled={!selectedConnection}
              className="px-3 py-1.5 bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 text-xs rounded-lg border border-purple-500/30 font-medium transition disabled:opacity-50"
            >
              Tether
            </button>
          </div>
        )}
      </div>

      {/* Footer / Delete */}
      <div className="flex items-center justify-between pt-2 border-t border-white/5">
        <span className="text-[10px] text-slate-500 font-mono">
          ID: {node.id}
        </span>
        <button
          onClick={() => onDeleteNode(node.id)}
          className="flex items-center gap-1.5 text-xs text-red-400/80 hover:text-red-300 transition"
        >
          <Trash2 className="w-3.5 h-3.5" /> Decommission Node
        </button>
      </div>
    </div>
  );
};
