import { useState } from "react";
import { Activity, GitCommitHorizontal, GitPullRequest, RefreshCw, ExternalLink, Users } from "lucide-react";
import "../styles/github-activity.css";

const DEFAULT_REPOSITORY = "praveensharma20/Developer-Productivity-Tool";

function parseRepository(value) {
  const trimmed = value.trim().replace(/\/$/, "");
  const urlMatch = trimmed.match(/github\.com\/([^/]+\/[^/?#]+)/i);
  const repository = (urlMatch?.[1] || trimmed).replace(/\.git$/i, "");
  return /^[\w.-]+\/[\w.-]+$/.test(repository) ? repository : null;
}

function relativeDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return date.toLocaleString();
}

function GitHubActivity() {
  const [repositoryInput, setRepositoryInput] = useState(DEFAULT_REPOSITORY);
  const [repository, setRepository] = useState("");
  const [commits, setCommits] = useState([]);
  const [pullRequests, setPullRequests] = useState([]);
  const [contributors, setContributors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loadActivity = async (event) => {
    event?.preventDefault();
    const parsedRepository = parseRepository(repositoryInput);
    if (!parsedRepository) {
      setError("Enter a repository as owner/name or paste its GitHub URL.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const baseUrl = `https://api.github.com/repos/${parsedRepository}`;
      const headers = { Accept: "application/vnd.github+json" };
      const [repoResponse, commitsResponse, pullsResponse, contributorsResponse] = await Promise.all([
        fetch(baseUrl, { headers }),
        fetch(`${baseUrl}/commits?per_page=10`, { headers }),
        fetch(`${baseUrl}/pulls?state=all&sort=updated&direction=desc&per_page=10`, { headers }),
        fetch(`${baseUrl}/contributors?per_page=10`, { headers }),
      ]);

      if ([repoResponse, commitsResponse, pullsResponse, contributorsResponse].some((response) => !response.ok)) {
        const failedResponse = [repoResponse, commitsResponse, pullsResponse, contributorsResponse].find((response) => !response.ok);
        if (failedResponse.status === 404) throw new Error("Repository not found, or it is private.");
        if (failedResponse.status === 403) throw new Error("GitHub API rate limit reached. Try again later.");
        throw new Error(`GitHub returned an error (${failedResponse.status}).`);
      }

      const [repoData, commitsData, pullsData, contributorsData] = await Promise.all([
        repoResponse.json(), commitsResponse.json(), pullsResponse.json(), contributorsResponse.json(),
      ]);
      setRepository(repoData);
      setCommits(commitsData);
      setPullRequests(pullsData);
      setContributors(contributorsData);
    } catch (fetchError) {
      setError(fetchError.message || "Could not load GitHub activity. Check your internet connection.");
      setRepository(null);
      setCommits([]);
      setPullRequests([]);
      setContributors([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="github-activity-page">
      <header className="github-activity-heading">
        <div><h1>GitHub Activity</h1><p>View recent commits, pull requests, and contributor activity from a public repository.</p></div>
        {repository && <button className="github-refresh" onClick={loadActivity} disabled={loading}><RefreshCw size={16} /> Refresh</button>}
      </header>

      <form className="github-repository-form" onSubmit={loadActivity}>
        <label htmlFor="github-repository">Public repository</label>
        <div className="github-repository-controls">
          <input id="github-repository" value={repositoryInput} onChange={(event) => setRepositoryInput(event.target.value)} placeholder="owner/repository or GitHub URL" />
          <button type="submit" disabled={loading}>{loading ? "Loading…" : "Load activity"}</button>
        </div>
        <p>For example: owner/project-name. This page reads public GitHub data; private repositories need authentication.</p>
      </form>

      {error && <div className="github-activity-error" role="alert">{error}</div>}

      {repository && (
        <>
          <section className="github-repository-card">
            <div><Activity size={20} /><div><h2>{repository.full_name}</h2><p>{repository.description || "No description provided."}</p></div></div>
            <a href={repository.html_url} target="_blank" rel="noreferrer">Open repository <ExternalLink size={15} /></a>
            <span>{repository.stargazers_count} stars · {repository.forks_count} forks</span>
          </section>

          <div className="github-activity-grid">
            <section className="github-activity-panel">
              <h2><GitCommitHorizontal size={19} /> Recent commits</h2>
              {commits.length ? commits.map((commit) => (
                <a className="github-activity-item" href={commit.html_url} target="_blank" rel="noreferrer" key={commit.sha}>
                  <strong>{commit.commit.message.split("\n")[0]}</strong>
                  <span>{commit.commit.author?.name || "Unknown author"} · {relativeDate(commit.commit.author?.date)}</span>
                  <code>{commit.sha.slice(0, 7)}</code>
                </a>
              )) : <p className="github-activity-empty">No recent commits found.</p>}
            </section>

            <section className="github-activity-panel">
              <h2><GitPullRequest size={19} /> Recent pull requests</h2>
              {pullRequests.length ? pullRequests.map((pull) => (
                <a className="github-activity-item" href={pull.html_url} target="_blank" rel="noreferrer" key={pull.id}>
                  <strong>#{pull.number} {pull.title}</strong>
                  <span>{pull.user?.login || "Unknown author"} · Updated {relativeDate(pull.updated_at)}</span>
                  <em className={`github-pr-state ${pull.state === "open" ? "is-open" : "is-closed"}`}>{pull.state}{pull.merged_at ? " · merged" : ""}</em>
                </a>
              )) : <p className="github-activity-empty">No pull requests found.</p>}
            </section>

            <section className="github-activity-panel github-contributors-panel">
              <h2><Users size={19} /> Top contributors</h2>
              {contributors.length ? contributors.map((contributor) => (
                <a className="github-contributor" href={contributor.html_url} target="_blank" rel="noreferrer" key={contributor.id}>
                  <img src={contributor.avatar_url} alt="" loading="lazy" />
                  <strong>{contributor.login || "Anonymous contributor"}</strong>
                  <span>{contributor.contributions} contributions</span>
                </a>
              )) : <p className="github-activity-empty">No contributor activity found.</p>}
            </section>
          </div>
        </>
      )}
    </div>
  );
}

export default GitHubActivity;
