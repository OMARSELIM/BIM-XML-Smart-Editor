import React, { useState, useRef, useCallback } from 'react';
import { EditorNode } from './components/EditorNode';
import { parseXml, nodeToXmlString, searchTree, flattenForCsv } from './utils/xmlUtils';
import { analyzeXmlContent } from './services/geminiService';
import { XmlNode } from './types';
import { 
  FileCode, 
  Search, 
  Save, 
  Download, 
  FileSpreadsheet, 
  Bot, 
  AlertCircle,
  Menu,
  CheckCircle,
  Loader2
} from 'lucide-react';

const App: React.FC = () => {
  // State
  const [rootNode, setRootNode] = useState<XmlNode | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [aiPanelOpen, setAiPanelOpen] = useState(false);
  const [aiResponse, setAiResponse] = useState<string>('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string>('Ready');

  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- Actions ---

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setStatusMessage('Loading file...');

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      const parsed = parseXml(content);
      if (parsed) {
        setRootNode(parsed);
        setStatusMessage(`Loaded ${file.name}`);
      } else {
        setStatusMessage('Error parsing XML file.');
      }
    };
    reader.readAsText(file);
  };

  const handleSaveXml = () => {
    if (!rootNode || !fileName) return;
    const xmlString = nodeToXmlString(rootNode);
    const blob = new Blob([xmlString], { type: 'text/xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `MODIFIED_${fileName}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setStatusMessage('File saved.');
  };

  const handleExportCsv = () => {
    if (!rootNode) return;
    const csvContent = "Path,Attribute_Name,Attribute_Value,Content\n" + flattenForCsv(rootNode);
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${fileName || 'data'}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setStatusMessage('Exported to CSV.');
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rootNode) return;
    // Perform search which updates the "match" and "isOpen" flags in the tree
    const newRoot = searchTree({ ...rootNode }, searchQuery);
    setRootNode(newRoot);
    setStatusMessage(searchQuery ? `Search results for "${searchQuery}" highlighted.` : 'Search cleared.');
  };

  const handleAiAnalysis = async (promptType: 'summary' | 'clashes' | 'structure') => {
    if (!rootNode) return;
    setIsAiLoading(true);
    setAiPanelOpen(true);
    setAiResponse('Thinking...');

    let prompt = "Analyze this BIM XML file.";
    if (promptType === 'clashes') prompt = "Identify the major clash groups and provide a summary of interferences.";
    if (promptType === 'structure') prompt = "Analyze the structure of this XML. Is it a valid Navisworks or Revit schema? Suggest optimization.";

    const response = await analyzeXmlContent(rootNode, prompt);
    setAiResponse(response);
    setIsAiLoading(false);
  };

  // --- UI ---

  return (
    <div className="flex h-screen w-full bg-dark-bg text-gray-200 overflow-hidden font-sans">
      
      {/* Sidebar / Tools */}
      <div className="w-16 md:w-20 bg-dark-panel border-r border-dark-border flex flex-col items-center py-6 gap-6 z-20">
        <div className="w-10 h-10 bg-gradient-to-br from-bim-500 to-bim-600 rounded-lg flex items-center justify-center shadow-lg shadow-bim-500/20 mb-4">
          <FileCode className="text-white" size={24} />
        </div>

        <button 
          onClick={() => fileInputRef.current?.click()}
          className="p-3 rounded-xl hover:bg-white/10 transition-colors tooltip group relative"
          title="Open XML"
        >
          <Menu className="text-gray-400 group-hover:text-white" />
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileUpload} 
            className="hidden" 
            accept=".xml"
          />
        </button>

        <button 
          onClick={handleSaveXml}
          disabled={!rootNode}
          className={`p-3 rounded-xl transition-colors group ${!rootNode ? 'opacity-30 cursor-not-allowed' : 'hover:bg-white/10'}`}
          title="Save XML"
        >
          <Save className="text-gray-400 group-hover:text-bim-400" />
        </button>

        <button 
          onClick={handleExportCsv}
          disabled={!rootNode}
          className={`p-3 rounded-xl transition-colors group ${!rootNode ? 'opacity-30 cursor-not-allowed' : 'hover:bg-white/10'}`}
          title="Export to Excel/CSV"
        >
          <FileSpreadsheet className="text-gray-400 group-hover:text-green-400" />
        </button>

        <div className="flex-1" />

        <button 
          onClick={() => setAiPanelOpen(!aiPanelOpen)}
          disabled={!rootNode}
          className={`p-3 rounded-xl transition-colors group ${!rootNode ? 'opacity-30 cursor-not-allowed' : 'hover:bg-white/10 bg-white/5'}`}
          title="BIM AI Copilot"
        >
          <Bot className="text-purple-400 group-hover:text-purple-300" />
        </button>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Top Bar */}
        <div className="h-16 border-b border-dark-border bg-dark-bg/95 backdrop-blur flex items-center px-6 justify-between">
            <div className="flex flex-col">
                <h1 className="text-lg font-semibold tracking-tight text-white">BIM XML Smart Editor</h1>
                <span className="text-xs text-gray-500 font-mono">
                    {fileName ? fileName : 'No file loaded'}
                </span>
            </div>

            {/* Search Bar */}
            <form onSubmit={handleSearch} className="relative w-96 hidden md:block">
                <input 
                    type="text"
                    placeholder="Search tags, attributes, values..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-dark-panel border border-dark-border rounded-full py-2 pl-10 pr-4 text-sm focus:outline-none focus:border-bim-500 transition-colors"
                />
                <Search size={16} className="absolute left-3 top-2.5 text-gray-500" />
            </form>
        </div>

        {/* Editor Area */}
        <div className="flex-1 overflow-auto relative bg-[#0B1120]">
            {!rootNode ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-500">
                    <FileCode size={64} className="mb-4 opacity-20" />
                    <p className="text-lg font-medium">No File Loaded</p>
                    <p className="text-sm">Upload a Navisworks or Revit XML file to begin.</p>
                    <button 
                        onClick={() => fileInputRef.current?.click()}
                        className="mt-6 px-6 py-2 bg-bim-600 hover:bg-bim-500 text-white rounded-md font-medium transition-colors"
                    >
                        Browse File
                    </button>
                </div>
            ) : (
                <div className="p-6 pb-20">
                    <EditorNode 
                        node={rootNode}
                        onUpdate={(updated) => setRootNode(updated)}
                        onDelete={() => setRootNode(null)} // Deleting root clears app
                        selectedId={selectedNodeId}
                        onSelect={setSelectedNodeId}
                    />
                </div>
            )}
        </div>

        {/* Status Bar */}
        <div className="h-8 bg-dark-panel border-t border-dark-border flex items-center px-4 text-xs text-gray-500 justify-between">
            <span className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${rootNode ? 'bg-green-500' : 'bg-gray-500'}`} />
                {statusMessage}
            </span>
            <span>React 18 • TypeScript • Tailwind</span>
        </div>
      </div>

      {/* AI Panel (Right Drawer) */}
      {aiPanelOpen && (
          <div className="w-96 bg-dark-panel border-l border-dark-border shadow-2xl flex flex-col absolute right-0 top-0 bottom-0 z-30 transform transition-transform">
              <div className="h-16 border-b border-dark-border flex items-center px-6 justify-between bg-dark-panel">
                  <h2 className="font-semibold text-white flex items-center gap-2">
                      <Bot size={18} className="text-purple-400" />
                      BIM Copilot
                  </h2>
                  <button onClick={() => setAiPanelOpen(false)} className="text-gray-500 hover:text-white">&times;</button>
              </div>
              
              <div className="flex-1 overflow-auto p-6 space-y-6">
                  {/* Quick Actions */}
                  <div className="grid grid-cols-2 gap-2">
                      <button 
                        onClick={() => handleAiAnalysis('summary')}
                        className="bg-purple-900/30 hover:bg-purple-900/50 border border-purple-500/30 text-purple-200 text-xs py-2 px-3 rounded text-center transition-colors"
                      >
                          Summarize File
                      </button>
                      <button 
                        onClick={() => handleAiAnalysis('clashes')}
                        className="bg-red-900/30 hover:bg-red-900/50 border border-red-500/30 text-red-200 text-xs py-2 px-3 rounded text-center transition-colors"
                      >
                          Analyze Clashes
                      </button>
                      <button 
                        onClick={() => handleAiAnalysis('structure')}
                        className="col-span-2 bg-blue-900/30 hover:bg-blue-900/50 border border-blue-500/30 text-blue-200 text-xs py-2 px-3 rounded text-center transition-colors"
                      >
                          Check Structure & Syntax
                      </button>
                  </div>

                  {/* Response Area */}
                  <div className="bg-dark-bg rounded-lg p-4 border border-dark-border min-h-[200px] text-sm leading-relaxed text-gray-300">
                      {isAiLoading ? (
                          <div className="flex flex-col items-center justify-center h-full gap-3 text-gray-500">
                              <Loader2 className="animate-spin" />
                              <span>Analyzing XML Structure...</span>
                          </div>
                      ) : (
                          aiResponse ? (
                              <div className="whitespace-pre-wrap font-mono text-xs">{aiResponse}</div>
                          ) : (
                              <div className="text-gray-600 italic text-center mt-10">
                                  Select an action above to analyze the loaded BIM XML data.
                              </div>
                          )
                      )}
                  </div>
              </div>
              
              <div className="p-4 border-t border-dark-border bg-dark-bg/50">
                   <p className="text-[10px] text-gray-500 text-center">
                       Powered by Google Gemini 2.5 Flash. 
                       <br/>Do not upload sensitive PII.
                   </p>
              </div>
          </div>
      )}
    </div>
  );
};

export default App;