import Anthropic from '@anthropic-ai/sdk';

/**
 * Initialize Anthropic client with API key from environment
 */
const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export interface ChallengeAnalysis {
  challenge: string;
  steps: string[];
  hints: string[];
  difficulty: 'easy' | 'medium' | 'hard';
  explanation?: string;
  code?: string; // A megoldás kódja
  language?: string; // Programozási nyelv
}

/**
 * Analyze a screenshot to detect and help solve coding challenges
 * @param imageBase64 - Base64 encoded image data
 * @param imageMediaType - MIME type of the image (e.g., 'image/png')
 * @returns Promise with challenge analysis
 */
export async function analyzeChallenge(
  imageBase64: string,
  imageMediaType: 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif'
): Promise<ChallengeAnalysis> {
  try {
    console.log('🔍 Starting challenge analysis...');
    console.log('📝 Model:', 'claude-3-haiku-20240307');
    console.log('🔑 API Key present:', !!process.env.ANTHROPIC_API_KEY);
    console.log('🔑 API Key prefix:', process.env.ANTHROPIC_API_KEY?.substring(0, 10) + '...');
    
    const message = await anthropic.messages.create({
      model: 'claude-3-haiku-20240307',
      max_tokens: 4096,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: {
                type: 'base64',
                media_type: imageMediaType,
                data: imageBase64,
              },
            },
            {
              type: 'text',
              text: `Analyze this screenshot of a coding challenge or programming problem. Please:

1. Identify and describe the challenge/problem shown in the image
2. Provide the COMPLETE WORKING CODE SOLUTION (not just steps!)
3. Detect the programming language from the image
4. Give helpful hints for understanding the solution
5. Estimate the difficulty level (easy, medium, hard)
6. Add any additional explanation if needed

Format your response as JSON with this structure:
{
  "challenge": "description of the challenge",
  "code": "the complete working code solution",
  "language": "javascript|python|java|etc",
  "steps": ["step 1 explanation", "step 2 explanation", ...],
  "hints": ["hint 1", "hint 2", ...],
  "difficulty": "easy|medium|hard",
  "explanation": "optional additional context"
}

Important: 
- The "code" field must contain the COMPLETE, WORKING, COPY-PASTEABLE solution code
- In the "code" field, use \\n for newlines, \\t for tabs (proper JSON escaping)
- Return ONLY valid JSON with properly escaped strings, no markdown formatting or extra text.
- Make sure all string values are properly escaped for JSON (newlines as \\n, quotes as \\", etc.)`,
            },
          ],
        },
      ],
    });

    // Extract text content from response
    const textContent = message.content.find((block) => block.type === 'text');
    if (!textContent || textContent.type !== 'text') {
      throw new Error('No text content in Claude response');
    }

    // Parse JSON response
    const responseText = textContent.text.trim();
    
    console.log('📄 Raw response:', responseText.substring(0, 200));

    // Remove markdown code blocks if present
    let jsonText = responseText
      .replace(/^```json\n?/, '')
      .replace(/\n?```$/, '')
      .trim();
    
    // Try to parse the JSON
    const analysis: ChallengeAnalysis = JSON.parse(jsonText);
    
    // Validate response structure
    if (!analysis.challenge || !Array.isArray(analysis.steps) || !Array.isArray(analysis.hints)) {
      throw new Error('Invalid response structure from Claude');
    }
    
    console.log('✅ Analysis successful!');
    return analysis;
  } catch (error) {
    console.error('❌ Error analyzing challenge:', error);
    console.error('📋 Error details:', JSON.stringify(error, null, 2));
    throw new Error(
      error instanceof Error ? error.message : 'Failed to analyze challenge'
    );
  }
}

/**
 * Get a hint for a specific step in the challenge
 * @param challenge - The challenge description
 * @param step - The current step number
 * @returns Promise with hint text
 */
export async function getHintForStep(
  challenge: string,
  step: number
): Promise<string> {
  try {
    const message = await anthropic.messages.create({
      model: 'claude-3-haiku-20240307',
      max_tokens: 1024,
      messages: [
        {
          role: 'user',
          content: `For this coding challenge: "${challenge}"

I'm stuck on step ${step}. Can you give me a helpful hint without fully solving it?

Return only the hint text, no formatting.`,
        },
      ],
    });

    const textContent = message.content.find((block) => block.type === 'text');
    if (!textContent || textContent.type !== 'text') {
      throw new Error('No text content in Claude response');
    }

    return textContent.text.trim();
  } catch (error) {
    console.error('Error getting hint:', error);
    throw new Error(
      error instanceof Error ? error.message : 'Failed to get hint'
    );
  }
}

export default anthropic;
