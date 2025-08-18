import { useState, useCallback } from 'react';
import { WizardFormData } from '../NewWorkspaceWizard';

export interface UseWizardPromptReturn {
  useSchemaCollector: boolean;
  setUseSchemaCollector: (use: boolean) => void;
  copyPromptStatus: string;
  copyPrompt: (formData: WizardFormData) => Promise<void>;
}

export const useWizardPrompt = (): UseWizardPromptReturn => {
  const [useSchemaCollector, setUseSchemaCollector] = useState(true);
  const [copyPromptStatus, setCopyPromptStatus] = useState('');

  const generatePrompt = useCallback(async (sql: string, useSchemaCollector: boolean, actualValues: string): Promise<string> => {
    // Build the base prompt
    let prompt = `I want to run this SQL without database environment dependencies.
Please create only the WITH clause to define the necessary tables as mock tables using VALUES statements without changing the original SQL.
Please respond with only the WITH clause, no SELECT statements are needed.`;

    // Add actual values information if available
    if (actualValues && actualValues.trim()) {
      const actualValuesLines = actualValues.trim().split('\n');
      const sampleCount = Math.min(3, actualValuesLines.length);
      const sampleData = actualValuesLines.slice(0, sampleCount).join('\n');
      
      prompt += `\n\nFor reference, here are some actual data samples (TSV format):
\`\`\`
${sampleData}${actualValuesLines.length > 3 ? '\n... (more rows available)' : ''}
\`\`\`
Please use similar data patterns and realistic values when creating the mock tables.`;
    }

    if (!useSchemaCollector) {
      // AI-assisted mode
      prompt += `\n\nSQL Query:
\`\`\`sql
${sql}
\`\`\``;
      
      return prompt;
    }

    // Schema-aware mode (simplified for now)
    try {
      // TODO: Implement schema extraction using rawsql-ts
      const mockTables = ['users(id, name, email)', 'orders(id, user_id, amount)'];
      const tableDescriptions = mockTables.join(', ');

      prompt += `\n\nThe SQL uses these tables: ${tableDescriptions}`;
      prompt += `\n\nSQL Query:
\`\`\`sql
${sql}
\`\`\``;

      return prompt;
    } catch (error) {
      throw new Error(`Schema analysis failed: ${error instanceof Error ? error.message : 'Unknown error'}. Please fix the SQL query to resolve ambiguous column references (e.g., use table.column instead of column).`);
    }
  }, []);

  // Copy prompt functionality
  const copyPrompt = useCallback(async (formData: WizardFormData) => {
    try {
      setCopyPromptStatus('Copying...');
      
      if (!formData.selectionQuery.trim()) {
        throw new Error('No SQL query found');
      }

      const prompt = await generatePrompt(formData.selectionQuery, useSchemaCollector, formData.actualValues);
      
      await navigator.clipboard.writeText(prompt);
      setCopyPromptStatus('Copied!');
      setTimeout(() => setCopyPromptStatus(''), 2000);
      
    } catch (error) {
      console.error('Copy prompt failed:', error);
      setCopyPromptStatus('Failed');
      setTimeout(() => setCopyPromptStatus(''), 2000);
      
      throw error; // Re-throw for error handling in component
    }
  }, [generatePrompt, useSchemaCollector]);

  return {
    useSchemaCollector,
    setUseSchemaCollector,
    copyPromptStatus,
    copyPrompt
  };
};