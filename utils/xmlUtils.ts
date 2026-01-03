import { XmlNode, XmlAttribute } from '../types';

// Helper to generate unique IDs
const generateId = () => Math.random().toString(36).substr(2, 9);

/**
 * Parses a raw XML string into a structured XmlNode tree.
 */
export const parseXml = (xmlString: string): XmlNode | null => {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(xmlString, 'text/xml');
    
    // Check for parse errors
    const errorNode = doc.querySelector('parsererror');
    if (errorNode) {
      throw new Error('Error parsing XML');
    }

    return domNodeToXmlNode(doc.documentElement, 0);
  } catch (e) {
    console.error(e);
    return null;
  }
};

const domNodeToXmlNode = (domNode: Element, depth: number): XmlNode => {
  const attributes: XmlAttribute[] = [];
  if (domNode.hasAttributes()) {
    for (let i = 0; i < domNode.attributes.length; i++) {
      const attr = domNode.attributes.item(i);
      if (attr) {
        attributes.push({ name: attr.name, value: attr.value });
      }
    }
  }

  // Handle children
  const children: XmlNode[] = [];
  let content: string | null = null;

  // Check child nodes
  domNode.childNodes.forEach((child) => {
    if (child.nodeType === Node.ELEMENT_NODE) {
      children.push(domNodeToXmlNode(child as Element, depth + 1));
    } else if (child.nodeType === Node.TEXT_NODE) {
      const text = child.nodeValue?.trim();
      if (text) {
        content = text;
      }
    } else if (child.nodeType === Node.CDATA_SECTION_NODE) {
       const text = child.nodeValue?.trim();
       if (text) content = text;
    }
  });

  return {
    id: generateId(),
    tagName: domNode.tagName,
    attributes,
    children,
    content,
    depth,
    isOpen: true // Default to open
  };
};

/**
 * Converts the XmlNode tree back to a string for saving.
 */
export const nodeToXmlString = (node: XmlNode): string => {
  let xml = `<${node.tagName}`;

  // Add attributes
  node.attributes.forEach(attr => {
    xml += ` ${attr.name}="${attr.value}"`;
  });

  const hasChildren = node.children.length > 0;
  const hasContent = node.content !== null && node.content.length > 0;

  if (!hasChildren && !hasContent) {
    xml += ' />';
    return xml;
  }

  xml += '>';

  if (hasContent) {
    // Escape special chars
    xml += node.content!.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  if (hasChildren) {
    node.children.forEach(child => {
      xml += nodeToXmlString(child);
    });
  }

  xml += `</${node.tagName}>`;
  return xml;
};

/**
 * Searches the tree and marks nodes that match the query
 */
export const searchTree = (node: XmlNode, query: string): XmlNode => {
  if (!query) return { ...node, isMatch: false, isOpen: true };

  const lowerQuery = query.toLowerCase();
  
  // Check current node
  const matchesTag = node.tagName.toLowerCase().includes(lowerQuery);
  const matchesAttr = node.attributes.some(a => 
    a.name.toLowerCase().includes(lowerQuery) || a.value.toLowerCase().includes(lowerQuery)
  );
  const matchesContent = node.content?.toLowerCase().includes(lowerQuery) || false;

  const isMatch = matchesTag || matchesAttr || matchesContent;

  // Recursively check children
  const processedChildren = node.children.map(child => searchTree(child, query));
  
  // If a child has a match, this parent should remain open
  const hasMatchingChild = processedChildren.some(child => child.isMatch || child.isOpen); // Logic: keep open if child matched

  return {
    ...node,
    isMatch,
    isOpen: isMatch || hasMatchingChild, // Auto expand path to match
    children: processedChildren
  };
};

/**
 * Flat export for "Excel-like" CSV
 */
export const flattenForCsv = (node: XmlNode, parentPath: string = ''): string => {
  let csv = '';
  const currentPath = parentPath ? `${parentPath}/${node.tagName}` : node.tagName;

  // Header row if needed (handled by caller usually, but here we just dump data)
  // Format: Path, Attribute, Value, Content
  
  // Add self attributes
  node.attributes.forEach(attr => {
    csv += `"${currentPath}","@${attr.name}","${attr.value.replace(/"/g, '""')}",""\n`;
  });

  // Add self content
  if (node.content) {
    csv += `"${currentPath}","(text)","","${node.content.replace(/"/g, '""')}"\n`;
  }

  // Recurse
  node.children.forEach(child => {
    csv += flattenForCsv(child, currentPath);
  });

  return csv;
};