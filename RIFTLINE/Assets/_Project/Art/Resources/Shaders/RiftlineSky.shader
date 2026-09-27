// Stylized golden-hour sky: vertical gradient, warm horizon glow toward the sun, sun disc and soft haze band.
Shader "Riftline/Sky"
{
    Properties
    {
        _TopColor ("Top", Color) = (0.24, 0.43, 0.66, 1)
        _HorizonColor ("Horizon", Color) = (0.96, 0.70, 0.48, 1)
        _GroundColor ("Ground", Color) = (0.22, 0.2, 0.19, 1)
        _SunColor ("Sun", Color) = (1, 0.86, 0.62, 1)
        _SunDir ("Sun Direction (to sun)", Vector) = (0.3, 0.25, 0.9, 0)
        _SunSize ("Sun Size", Range(0.0005, 0.05)) = 0.006
        _Exposure ("Exposure", Range(0.2, 4)) = 1.2
    }
    SubShader
    {
        Tags { "Queue"="Background" "RenderType"="Background" "PreviewType"="Skybox" "RenderPipeline"="UniversalPipeline" }
        Cull Off ZWrite Off

        Pass
        {
            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"

            CBUFFER_START(UnityPerMaterial)
                half4 _TopColor;
                half4 _HorizonColor;
                half4 _GroundColor;
                half4 _SunColor;
                float4 _SunDir;
                float _SunSize;
                float _Exposure;
            CBUFFER_END

            struct Attributes { float4 positionOS : POSITION; };
            struct Varyings { float4 positionCS : SV_POSITION; float3 dir : TEXCOORD0; };

            Varyings vert (Attributes v)
            {
                Varyings o;
                o.positionCS = TransformObjectToHClip(v.positionOS.xyz);
                o.dir = v.positionOS.xyz;
                return o;
            }

            half4 frag (Varyings i) : SV_Target
            {
                float3 d = normalize(i.dir);
                float3 s = normalize(_SunDir.xyz);
                float h = d.y;
                float sunDot = saturate(dot(d, s));
                half3 sky = lerp(_HorizonColor.rgb, _TopColor.rgb, pow(saturate(h), 0.45));
                half3 ground = lerp(_HorizonColor.rgb * 0.6, _GroundColor.rgb, saturate(-h * 4.0));
                half3 col = h >= 0 ? sky : ground;
                col += _HorizonColor.rgb * pow(sunDot, 6.0) * 0.55 * saturate(1.0 - abs(h) * 1.5);
                col += _SunColor.rgb * pow(sunDot, 64.0) * 0.6;
                float disc = smoothstep(1.0 - _SunSize, 1.0 - _SunSize * 0.6, sunDot);
                col += _SunColor.rgb * disc * 6.0;
                float haze = exp(-abs(h) * 14.0);
                col = lerp(col, _HorizonColor.rgb * 1.1, haze * 0.35);
                return half4(col * _Exposure, 1);
            }
            ENDHLSL
        }
    }
    Fallback Off
}
