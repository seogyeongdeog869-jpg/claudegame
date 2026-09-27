using System.Collections.Generic;
using System.Globalization;
using System.Text;
using UnityEngine;

namespace Riftline
{
    /// <summary>Minimal JSON reader (objects, arrays, numbers, strings, bools, null) with typed accessors.
    /// JsonUtility cannot read nested arrays like [[x,y,z],...], which the asset pipeline emits.</summary>
    public readonly struct JsonNode
    {
        readonly object value;

        JsonNode(object value) => this.value = value;

        public bool IsNull => value == null;
        public bool IsArray => value is List<object>;
        public bool IsObject => value is Dictionary<string, object>;

        public JsonNode this[string key] =>
            value is Dictionary<string, object> d && d.TryGetValue(key, out var v) ? new JsonNode(v) : default;

        public JsonNode this[int index] =>
            value is List<object> l && index >= 0 && index < l.Count ? new JsonNode(l[index]) : default;

        public int Count => value is List<object> l ? l.Count : value is Dictionary<string, object> d ? d.Count : 0;

        public IEnumerable<JsonNode> Items
        {
            get
            {
                if (value is List<object> l)
                    foreach (var v in l)
                        yield return new JsonNode(v);
            }
        }

        public float AsFloat(float fallback = 0f) => value is double d ? (float)d : fallback;
        public bool AsBool(bool fallback = false) => value is bool b ? b : fallback;
        public string AsString(string fallback = null) => value as string ?? fallback;

        public Vector2 AsVector2() => new Vector2(this[0].AsFloat(), this[1].AsFloat());
        public Vector3 AsVector3() => new Vector3(this[0].AsFloat(), this[1].AsFloat(), this[2].AsFloat());

        public Color AsColor(Color fallback)
        {
            if (value is string s)
                return ColorUtility.TryParseHtmlString(s.StartsWith("#") ? s : "#" + s, out var c) ? c : fallback;
            if (value is List<object> l && l.Count >= 3)
                return new Color(this[0].AsFloat(), this[1].AsFloat(), this[2].AsFloat(), l.Count > 3 ? this[3].AsFloat(1f) : 1f);
            return fallback;
        }

        public static JsonNode Parse(string json)
        {
            var p = new Parser(json);
            return new JsonNode(p.ParseValue());
        }

        sealed class Parser
        {
            readonly string s;
            int i;

            public Parser(string s) => this.s = s;

            void SkipWs()
            {
                while (i < s.Length)
                {
                    char c = s[i];
                    if (char.IsWhiteSpace(c)) i++;
                    else if (c == '/' && i + 1 < s.Length && s[i + 1] == '/')
                        while (i < s.Length && s[i] != '\n') i++;
                    else break;
                }
            }

            public object ParseValue()
            {
                SkipWs();
                if (i >= s.Length) return null;
                char c = s[i];
                switch (c)
                {
                    case '{': return ParseObject();
                    case '[': return ParseArray();
                    case '"': return ParseString();
                    case 't': i += 4; return true;
                    case 'f': i += 5; return false;
                    case 'n': i += 4; return null;
                    default: return ParseNumber();
                }
            }

            Dictionary<string, object> ParseObject()
            {
                var d = new Dictionary<string, object>();
                i++;
                while (true)
                {
                    SkipWs();
                    if (i >= s.Length) return d;
                    if (s[i] == '}') { i++; return d; }
                    if (s[i] == ',') { i++; continue; }
                    string key = ParseString();
                    SkipWs();
                    if (i < s.Length && s[i] == ':') i++;
                    d[key] = ParseValue();
                }
            }

            List<object> ParseArray()
            {
                var l = new List<object>();
                i++;
                while (true)
                {
                    SkipWs();
                    if (i >= s.Length) return l;
                    if (s[i] == ']') { i++; return l; }
                    if (s[i] == ',') { i++; continue; }
                    l.Add(ParseValue());
                }
            }

            string ParseString()
            {
                var sb = new StringBuilder();
                i++;
                while (i < s.Length)
                {
                    char c = s[i++];
                    if (c == '"') break;
                    if (c != '\\' || i >= s.Length) { sb.Append(c); continue; }
                    char e = s[i++];
                    switch (e)
                    {
                        case 'n': sb.Append('\n'); break;
                        case 't': sb.Append('\t'); break;
                        case 'r': sb.Append('\r'); break;
                        case 'b': sb.Append('\b'); break;
                        case 'f': sb.Append('\f'); break;
                        case 'u':
                            sb.Append((char)int.Parse(s.Substring(i, 4), NumberStyles.HexNumber));
                            i += 4;
                            break;
                        default: sb.Append(e); break;
                    }
                }
                return sb.ToString();
            }

            object ParseNumber()
            {
                int start = i;
                while (i < s.Length && "+-0123456789.eE".IndexOf(s[i]) >= 0) i++;
                if (i == start) { i++; return null; }
                return double.Parse(s.Substring(start, i - start), NumberStyles.Float, CultureInfo.InvariantCulture);
            }
        }
    }
}
