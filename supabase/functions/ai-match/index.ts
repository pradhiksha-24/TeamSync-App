// Supabase Edge Function: Secure Server-Side Gemini API Teammate & Project Matcher
// Deploy with: supabase functions deploy ai-match
// Set secret with: supabase secrets set GEMINI_API_KEY=your_gemini_api_key

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const apiKey = Deno.env.get('GEMINI_API_KEY');
    if (!apiKey) {
      return new Response(
        JSON.stringify({ fallback: true, reason: 'GEMINI_API_KEY not configured on server' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
      );
    }

    const { project, candidates } = await req.json();

    const prompt = `You are an AI academic project team-building engine for TeamSync.
Analyze this project and rank the candidate students based on complementary skills (not just identical skills, aim for a balanced cross-functional team), qualifications, experience, interests, and preferred roles.

Project:
Title: ${project.title}
Domain: ${project.domain}
Overview: ${project.short_overview}
Private Description: ${project.full_description || ''}
Problem Statement: ${project.problem_statement || ''}
Required Skills: ${(project.required_skills || []).join(', ')}
Required Roles: ${(project.required_roles || []).join(', ')}

Candidates:
${JSON.stringify(candidates)}

Return ONLY valid JSON with shape:
{
  "extractedRequirements": {
    "technicalSkills": string[],
    "languages": string[],
    "frameworks": string[],
    "domainExpertise": string[],
    "roles": string[]
  },
  "recommendations": [
    {
      "studentId": string,
      "compatibility": number (0-100),
      "matchedSkills": string[],
      "complementarySkills": string[],
      "explanation": string (1-2 concise sentences explaining why they fit and complement the team)
    }
  ]
}`;

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json', temperature: 0.3 },
        }),
      }
    );

    const data = await geminiRes.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const parsed = JSON.parse(rawText);

    return new Response(JSON.stringify({ fallback: false, ...parsed }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ fallback: true, error: String(err) }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    );
  }
});
