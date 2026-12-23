# whatif-render

Renders What If Lab shots in parallel on GitHub Actions, one runner per shot.
`python3 gh_render.py ID1 ID2` pushes the stories, waits, and brings the clips back.
Captions, song and watermark are added afterwards by `make_video.py ID --skip-render`, outside this repo.
