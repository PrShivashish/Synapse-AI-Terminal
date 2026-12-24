from main import app


def test_preview_does_not_use_host(tmp_path, monkeypatch):
    monkeypatch.chdir(tmp_path)
    (tmp_path/"notes.txt").write_text("private")
    client = app.test_client()
    assert client.get("/cwd").json["cwd"] == "/demo"
    def run(command):
        return client.post("/execute", json={"command":command}).json["output"]
    assert "Release checklist" in run("cat notes.txt")
    assert "notes.txt" in run("show me all text files")
    assert "demo.py" not in run("show me all text files")
    assert "Release" in run("grep tests")
    assert run("delete notes.txt").startswith("Error")
    assert (tmp_path/"notes.txt").read_text() == "private"


def test_validation():
    client = app.test_client()
    for body in [[], {}, {"command":12}, {"command":" "}, {"command":"a"*257}]:
        assert client.post("/execute", json=body).status_code == 400
