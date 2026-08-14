import dotenv from 'dotenv';
dotenv.config()
console.log("Token loaded:", process.env.GITHUB_PAT? "yes" : "no-missing")
import { loadGithubRepo} from './lib/loaders/githubLoader.js';


const owner = 'shaelle11';
const repo = 'ile-imo';

const docs = await loadGithubRepo(owner, repo);
console.log(`Fetched ${docs.length} files`)
console.log(docs[0])
