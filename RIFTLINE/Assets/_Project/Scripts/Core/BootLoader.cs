using System.Collections;
using UnityEngine;
using UnityEngine.SceneManagement;

namespace Riftline
{
    /// <summary>Boot scene: shows the logo while the Game scene loads (falls back to building the game in place).</summary>
    public class BootLoader : MonoBehaviour
    {
        const string GameScene = "Game";

        IEnumerator Start()
        {
            var canvas = UIFactory.Canvas("Boot", 100);
            var bg = UIFactory.Image(canvas.transform, "Bg", UITheme.Bg, UISprites.White);
            UIFactory.Fill(bg.rectTransform);
            var title = UIFactory.Label(canvas.transform, "Logo", "RIFTLINE", 150, UITheme.Text, TMPro.TextAlignmentOptions.Center, UITheme.Display);
            UIFactory.Fill(title.rectTransform);
            title.characterSpacing = 30f;
            var group = UIFactory.Group(title);
            group.alpha = 0f;
            Tween.Fade(group, 1f, 0.8f);
            yield return new WaitForSecondsRealtime(1.1f);
            if (Application.CanStreamedLevelBeLoaded(GameScene))
            {
                var op = SceneManager.LoadSceneAsync(GameScene);
                while (!op.isDone) yield return null;
            }
            else
            {
                Destroy(canvas.gameObject);
                new GameObject("GameDirector").AddComponent<GameDirector>();
            }
        }
    }
}
