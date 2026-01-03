import { GoogleGenAI } from "@google/genai";
import { XmlNode } from "../types";
import { nodeToXmlString } from "../utils/xmlUtils";

// Initialize the Gemini client
const getAiClient = () => {
    // In a real env, this comes from process.env.API_KEY. 
    // Assuming the environment is set up correctly as per instructions.
    // If process.env.API_KEY is missing, this will throw, which is expected behavior for this demo.
    return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

export const analyzeXmlContent = async (rootNode: XmlNode, promptContext: string = "Analyze this XML"): Promise<string> => {
    try {
        const ai = getAiClient();
        
        // Convert a simplified version of the XML to string to save tokens if it's huge
        // For this demo, we send the string representation
        let xmlStr = nodeToXmlString(rootNode);
        
        // Truncate if too large (safety mechanism)
        if (xmlStr.length > 30000) {
            xmlStr = xmlStr.substring(0, 30000) + "...(truncated)";
        }

        const prompt = `
        You are an expert BIM (Building Information Modeling) Data Analyst.
        
        Task: ${promptContext}
        
        Here is the XML Data snippet:
        \`\`\`xml
        ${xmlStr}
        \`\`\`
        
        Provide a concise, professional summary or answer. If it's a Clash Report, summarize clashes. If it's a Selection Set, describe the logic.
        `;

        const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: prompt,
            config: {
                thinkingConfig: { thinkingBudget: 0 } // Speed over deep thought for this
            }
        });

        return response.text || "No response generated.";

    } catch (error) {
        console.error("Gemini API Error:", error);
        return "Error connecting to AI Assistant. Please check your API Key configuration.";
    }
};

export const suggestFixes = async (xmlString: string): Promise<string> => {
     try {
        const ai = getAiClient();
        
        const prompt = `
        I have an XML file that might have structural errors or inconsistencies.
        Please scan this snippet and suggest fixes.
        
        XML:
        \`\`\`xml
        ${xmlString.substring(0, 10000)}
        \`\`\`
        `;

        const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: prompt,
        });

        return response.text || "No suggestions found.";

    } catch (error) {
        console.error("Gemini API Error:", error);
        return "Error analyzing XML structure.";
    }
}
