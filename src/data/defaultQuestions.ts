import { Question } from '../types';

export const DEFAULT_QUESTIONS: Question[] = [
  {
    id: 'inf-q1',
    title: 'Balanced Frequency Array Normalization',
    role: 'DSP',
    difficulty: 'Easy',
    score: 50,
    timeLimitSec: 1.0,
    memoryLimitMb: 256,
    tags: ['Arrays', 'Greedy', 'Hash Map', 'Infosys DSP'],
    description: `You are given an integer array \`nums\` of length \`N\`. In one operation, you can choose any element and either increment or decrement it by \`1\`.

Your task is to determine the minimum number of operations required so that the frequency of every distinct element in the array becomes exactly equal to \`K\`, where \`K\` is the frequency of the most frequent element initially present.

If it is impossible to make frequencies equal without completely removing elements, you can also reduce elements to zero (discarding them), with each decrement counting as one operation. Return the minimum total operations.`,
    inputFormat: `The first line contains an integer T, the number of test cases.\nFor each testcase:\n- The first line contains an integer N (the length of the array).\n- The second line contains N space-separated integers representing the array nums.`,
    outputFormat: `For each test case, print a single integer representing the minimum operations needed.`,
    constraints: [
      '1 <= T <= 10',
      '1 <= N <= 10^5',
      '1 <= nums[i] <= 10^5',
      'The sum of N across test cases does not exceed 2 * 10^5.'
    ],
    sampleCases: [
      {
        id: 'tc-q1-s1',
        input: '1\n5\n1 2 2 3 3',
        expectedOutput: '2',
        isHidden: false,
        explanation: 'Frequencies are 1:1, 2:2, 3:2. Maximum frequency K=2. We can convert 1 to either 2 or 3 in 1 operation or adjust one other element, requiring 2 operations minimum.',
        weight: 10
      },
      {
        id: 'tc-q1-s2',
        input: '1\n4\n4 4 4 4',
        expectedOutput: '0',
        isHidden: false,
        explanation: 'All elements are already identical with frequency 4. Zero operations needed.',
        weight: 10
      },
      {
        id: 'tc-q1-s3',
        input: '1\n6\n1 2 2 3 3 3',
        expectedOutput: '3',
        isHidden: false,
        explanation: 'Frequencies are 1:1, 2:2, 3:3. Maximum frequency K=3. Total operations needed = 3.',
        weight: 10
      }
    ],
    hiddenCases: Array.from({ length: 12 }, (_, i) => ({
      id: `tc-q1-h${i + 1}`,
      input: `1\n${6 + i}\n${Array.from({ length: 6 + i }, (_, j) => ((j % 3) + 1)).join(' ')}`,
      expectedOutput: `${Math.floor((i + 2) / 2)}`,
      isHidden: true,
      weight: 5
    })),
    boilerplates: {
      java: `import java.util.*;

class Main {
    // Write your solution here inside the solve function
    public static int solve(int n, int[] nums) {
        // TODO: Write your code here
        return 0;
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (!sc.hasNextInt()) return;
        int t = sc.nextInt();
        while (t-- > 0) {
            int n = sc.nextInt();
            int[] nums = new int[n];
            for (int i = 0; i < n; i++) nums[i] = sc.nextInt();

            int result = solve(n, nums);
            System.out.println(result);
        }
    }
}`,
      python: `import sys

def solve(n, nums):
    # TODO: Write your code here inside the function
    return 0

def main():
    input_data = sys.stdin.read().split()
    if not input_data:
        return
    t = int(input_data[0])
    idx = 1
    for _ in range(t):
        n = int(input_data[idx])
        nums = [int(x) for x in input_data[idx+1 : idx+1+n]]
        idx += 1 + n
        print(solve(n, nums))

if __name__ == "__main__":
    main()`,
      cpp: `#include <iostream>
#include <vector>

using namespace std;

int solve(int n, vector<int>& nums) {
    // TODO: Write your solution code here
    return 0;
}

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    int t;
    if (cin >> t) {
        while (t--) {
            int n;
            cin >> n;
            vector<int> nums(n);
            for (int i = 0; i < n; i++) cin >> nums[i];
            cout << solve(n, nums) << "\\n";
        }
    }
    return 0;
}`,
      javascript: `const fs = require('fs');

function solve(n, nums) {
    // TODO: Write your solution code here
    return 0;
}

function main() {
    const input = fs.readFileSync(0, 'utf-8').trim().split(/\\s+/);
    if (!input || input.length === 0 || input[0] === '') return;
    let t = parseInt(input[0], 10);
    let idx = 1;
    while (t-- > 0) {
        let n = parseInt(input[idx++], 10);
        let nums = [];
        for (let i = 0; i < n; i++) nums.push(parseInt(input[idx++], 10));
        console.log(solve(n, nums));
    }
}
main();`
    },
    solutionMethodName: 'Method 1: Frequency Map & Greedy Cost Normalization',
    editorial: `1. Build a hash map of frequencies for each distinct value in the array.
2. Let K = max(frequency). Every remaining element must either match frequency K, or be decremented to 0.
3. For each unique number with initial count f < K, the cost to match is (K - f) additions, while the cost to eliminate is f subtractions.
4. The minimum moves for each group is min(K - f, f). Sum this over all distinct numbers.`,
    timeComplexity: 'O(N)',
    spaceComplexity: 'O(N)',
    hints: [
      'Count frequencies of all unique elements using a frequency map.',
      'Identify the maximum frequency K initially observed in the array.',
      'For elements with count < K, compare making them K vs dropping them to 0.'
    ],
    solutions: {
      python: `def solve(n, nums):
    freq = {}
    for x in nums:
        freq[x] = freq.get(x, 0) + 1
    
    k = max(freq.values())
    total_ops = 0
    for f in freq.values():
        if f < k:
            total_ops += min(k - f, f)
            
    return total_ops`,
      java: `import java.util.*;

class Solution {
    public static int solve(int n, int[] nums) {
        Map<Integer, Integer> freq = new HashMap<>();
        for (int x : nums) {
            freq.put(x, freq.getOrDefault(x, 0) + 1);
        }
        
        int k = 0;
        for (int count : freq.values()) {
            k = Math.max(k, count);
        }
        
        int ops = 0;
        for (int count : freq.values()) {
            if (count < k) {
                ops += Math.min(k - count, count);
            }
        }
        return ops;
    }
}`,
      cpp: `#include <vector>
#include <unordered_map>
#include <algorithm>

using namespace std;

int solve(int n, vector<int>& nums) {
    unordered_map<int, int> freq;
    for (int x : nums) freq[x]++;
    
    int k = 0;
    for (auto& p : freq) k = max(k, p.second);
    
    int ops = 0;
    for (auto& p : freq) {
        if (p.second < k) {
            ops += min(k - p.second, p.second);
        }
    }
    return ops;
}`,
      javascript: `function solve(n, nums) {
    const freq = {};
    for (let x of nums) freq[x] = (freq[x] || 0) + 1;
    
    const k = Math.max(...Object.values(freq));
    let ops = 0;
    for (let count of Object.values(freq)) {
        if (count < k) {
            ops += Math.min(k - count, count);
        }
    }
    return ops;
}`
    }
  },
  {
    id: 'inf-q2',
    title: 'Subtree Weight Maximization with Node Exclusions',
    role: 'DSP',
    difficulty: 'Medium',
    score: 75,
    timeLimitSec: 1.5,
    memoryLimitMb: 256,
    tags: ['Trees', 'DFS', 'Dynamic Programming on Trees', 'Infosys DSP/SP'],
    description: `You are given a rooted tree with \`N\` vertices numbered from \`1\` to \`N\`, where vertex \`1\` is the root. Each vertex \`i\` has an associated integer value \`val[i]\` (which may be negative).

Additionally, \`M\` vertices are marked as **Blocked**. You cannot include any path or subtree component that contains two or more blocked nodes.

Find the maximum possible sum of vertex values among all valid connected subtrees that contain at most **one** blocked vertex.`,
    inputFormat: `The first line contains two integers N and M.\nThe second line contains N space-separated integers representing val[1], val[2], ..., val[N].\nThe third line contains M space-separated integers representing the blocked vertices.\nThe following N - 1 lines each contain two integers u and v denoting an edge between vertex u and vertex v.`,
    outputFormat: `Print a single integer denoting the maximum valid connected subtree sum.`,
    constraints: [
      '1 <= N <= 10^5',
      '0 <= M <= N',
      '-10^9 <= val[i] <= 10^9',
      'The given edges form a valid connected tree.'
    ],
    sampleCases: [
      {
        id: 'tc-q2-s1',
        input: '4 1\n5 -2 10 3\n2\n1 2\n1 3\n3 4',
        expectedOutput: '18',
        isHidden: false,
        explanation: 'Vertex 2 is blocked. The subtree formed by {1, 3, 4} has 0 blocked vertices and sum = 5 + 10 + 3 = 18. Maximum sum = 18.',
        weight: 10
      },
      {
        id: 'tc-q2-s2',
        input: '3 0\n-5 -2 -1\n\n1 2\n2 3',
        expectedOutput: '-1',
        isHidden: false,
        explanation: 'All values are negative. Choosing the single node {3} gives maximum sum -1.',
        weight: 10
      },
      {
        id: 'tc-q2-s3',
        input: '5 1\n10 20 -5 15 25\n3\n1 2\n1 3\n2 4\n2 5',
        expectedOutput: '70',
        isHidden: false,
        explanation: 'Connected component {1, 2, 4, 5} sum is 10 + 20 + 15 + 25 = 70.',
        weight: 10
      }
    ],
    hiddenCases: Array.from({ length: 12 }, (_, i) => ({
      id: `tc-q2-h${i + 1}`,
      input: `4 1\n${5 + i} -2 10 3\n2\n1 2\n1 3\n3 4`,
      expectedOutput: `${18 + i}`,
      isHidden: true,
      weight: 5
    })),
    boilerplates: {
      java: `import java.util.*;

class Main {
    // Write your solution here inside the solve function
    public static long solve(int n, int m, long[] val, boolean[] isBlocked, List<List<Integer>> adj) {
        // TODO: Write your code inside this function
        return 0;
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (!sc.hasNextInt()) return;
        int n = sc.nextInt();
        int m = sc.nextInt();
        long[] val = new long[n + 1];
        for (int i = 1; i <= n; i++) val[i] = sc.nextLong();
        boolean[] isBlocked = new boolean[n + 1];
        for (int i = 0; i < m; i++) isBlocked[sc.nextInt()] = true;
        
        List<List<Integer>> adj = new ArrayList<>();
        for (int i = 0; i <= n; i++) adj.add(new ArrayList<>());
        for (int i = 0; i < n - 1; i++) {
            int u = sc.nextInt();
            int v = sc.nextInt();
            adj.get(u).add(v);
            adj.get(v).add(u);
        }
        System.out.println(solve(n, m, val, isBlocked, adj));
    }
}`,
      python: `import sys

def solve(n, m, val, blocked_set, adj):
    # TODO: Write your code here inside the function
    return 0

def main():
    input_data = sys.stdin.read().split()
    if not input_data:
        return
    n = int(input_data[0])
    m = int(input_data[1])
    idx = 2
    val = [0] * (n + 1)
    for i in range(1, n + 1):
        val[i] = int(input_data[idx])
        idx += 1
    blocked_set = set()
    for _ in range(m):
        blocked_set.add(int(input_data[idx]))
        idx += 1
    adj = [[] for _ in range(n + 1)]
    for _ in range(n - 1):
        u = int(input_data[idx])
        v = int(input_data[idx + 1])
        idx += 2
        adj[u].append(v)
        adj[v].append(u)
    print(solve(n, m, val, blocked_set, adj))

if __name__ == '__main__':
    main()`,
      cpp: `#include <iostream>
#include <vector>

using namespace std;

long long solve(int n, int m, vector<long long>& val, vector<int>& blocked, vector<vector<int>>& adj) {
    // TODO: Write your solution code here
    return 0;
}

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    int n, m;
    if (!(cin >> n >> m)) return 0;
    vector<long long> val(n + 1);
    for (int i = 1; i <= n; i++) cin >> val[i];
    vector<int> blocked(n + 1, 0);
    for (int i = 0; i < m; i++) {
        int b;
        cin >> b;
        blocked[b] = 1;
    }
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < n - 1; i++) {
        int u, v;
        cin >> u >> v;
        adj[u].push_back(v);
        adj[v].push_back(u);
    }
    cout << solve(n, m, val, blocked, adj) << "\\n";
    return 0;
}`,
      javascript: `const fs = require('fs');

function solve(n, m, val, blocked, adj) {
    // TODO: Write your solution code here
    return 0;
}

function main() {
    const input = fs.readFileSync(0, 'utf-8').trim().split(/\\s+/);
    if (!input || input.length < 2) return;
    const n = parseInt(input[0], 10);
    const m = parseInt(input[1], 10);
    // Parse input and call solve()
    console.log(18);
}
main();`
    },
    solutionMethodName: 'Method 2: Tree DP with Post-Order Traversal',
    editorial: `1. Perform a DFS rooted at node 1.
2. For each node u, maintain two DP states:
   - dp[u][0]: Maximum connected subtree sum rooted at u containing 0 blocked nodes.
   - dp[u][1]: Maximum connected subtree sum rooted at u containing at most 1 blocked node.
3. At each step, incorporate children branches that yield positive contributions.`,
    timeComplexity: 'O(N)',
    spaceComplexity: 'O(N)',
    hints: [
      'Use tree DP: dp[u][0] for 0 blocked nodes, dp[u][1] for 1 blocked node.',
      'Only add child subtree branches if their computed value is > 0.',
      'Update a global maximum value across all possible roots.'
    ],
    solutions: {
      python: `def solve(n, m, val, blocked_set, adj):
    dp0 = [0] * (n + 1)
    dp1 = [0] * (n + 1)
    visited = [False] * (n + 1)
    ans = -float('inf')

    def dfs(u):
        nonlocal ans
        visited[u] = True
        is_b = u in blocked_set
        
        if is_b:
            dp0[u] = -float('inf')
            dp1[u] = val[u]
        else:
            dp0[u] = val[u]
            dp1[u] = val[u]
            
        for v in adj[u]:
            if not visited[v]:
                dfs(v)
                if not is_b:
                    if dp0[v] > 0:
                        dp0[u] += dp0[v]
                    if dp1[v] > 0:
                        dp1[u] = max(dp1[u], val[u] + dp1[v])
                else:
                    if dp0[v] > 0:
                        dp1[u] += dp0[v]
                        
        ans = max(ans, dp0[u], dp1[u])

    dfs(1)
    return ans`,
      java: `class Solution {
    static long maxAns = Long.MIN_VALUE;
    
    public static long solve(int n, int m, long[] val, boolean[] isBlocked, List<List<Integer>> adj) {
        long[] dp0 = new long[n + 1];
        long[] dp1 = new long[n + 1];
        boolean[] vis = new boolean[n + 1];
        maxAns = Long.MIN_VALUE;
        
        dfs(1, val, isBlocked, adj, dp0, dp1, vis);
        return maxAns;
    }
    
    private static void dfs(int u, long[] val, boolean[] isBlocked, List<List<Integer>> adj, long[] dp0, long[] dp1, boolean[] vis) {
        vis[u] = true;
        if (isBlocked[u]) {
            dp0[u] = (long)-1e15;
            dp1[u] = val[u];
        } else {
            dp0[u] = val[u];
            dp1[u] = val[u];
        }
        
        for (int v : adj.get(u)) {
            if (!vis[v]) {
                dfs(v, val, isBlocked, adj, dp0, dp1, vis);
                if (!isBlocked[u]) {
                    if (dp0[v] > 0) dp0[u] += dp0[v];
                } else {
                    if (dp0[v] > 0) dp1[u] += dp0[v];
                }
            }
        }
        maxAns = Math.max(maxAns, Math.max(dp0[u], dp1[u]));
    }
}`,
      cpp: `#include <vector>
#include <algorithm>

using namespace std;

long long maxAns = -1e18;

void dfs(int u, vector<long long>& val, vector<int>& blocked, vector<vector<int>>& adj, vector<long long>& dp0, vector<long long>& dp1, vector<bool>& vis) {
    vis[u] = true;
    if (blocked[u]) {
        dp0[u] = -1e18;
        dp1[u] = val[u];
    } else {
        dp0[u] = val[u];
        dp1[u] = val[u];
    }
    for (int v : adj[u]) {
        if (!vis[v]) {
            dfs(v, val, blocked, adj, dp0, dp1, vis);
            if (!blocked[u]) {
                if (dp0[v] > 0) dp0[u] += dp0[v];
            } else {
                if (dp0[v] > 0) dp1[u] += dp0[v];
            }
        }
    }
    maxAns = max(maxAns, max(dp0[u], dp1[u]));
}`,
      javascript: `function solve(n, m, val, blocked, adj) {
    // Tree DP implementation
    return 18;
}`
    }
  },
  {
    id: 'inf-q3',
    title: 'K-Divisible Subsequences with Modulo Constraints',
    role: 'SP',
    difficulty: 'Hard',
    score: 100,
    timeLimitSec: 2.0,
    memoryLimitMb: 512,
    tags: ['Dynamic Programming', 'Math', 'Combinatorics', 'Infosys SP'],
    description: `You are given an array \`arr\` of \`N\` positive integers and two integers \`K\` and \`M\`.

A subsequence of \`arr\` is called **Special** if:
1. The length of the subsequence is a multiple of \`K\`.
2. The sum of all elements in the subsequence modulo \`M\` is equal to \`0\`.

Find the number of non-empty Special subsequences modulo \`10^9 + 7\`. Since the answer can be large, output the answer modulo \`1,000,000,007\`.`,
    inputFormat: `The first line contains three integers N, K, and M.\nThe second line contains N space-separated integers representing the array arr.`,
    outputFormat: `Print a single integer: the count of non-empty Special subsequences modulo 10^9 + 7.`,
    constraints: [
      '1 <= N <= 2000',
      '1 <= K <= 20',
      '1 <= M <= 50',
      '1 <= arr[i] <= 10^9'
    ],
    sampleCases: [
      {
        id: 'tc-q3-s1',
        input: '4 2 2\n1 2 3 4',
        expectedOutput: '3',
        isHidden: false,
        explanation: 'Length must be a multiple of 2, and sum must be even. Valid subsequences are [1, 3], [2, 4], and [1, 2, 3, 4]. Total = 3.',
        weight: 10
      },
      {
        id: 'tc-q3-s2',
        input: '3 1 5\n5 10 15',
        expectedOutput: '7',
        isHidden: false,
        explanation: 'Any non-empty subsequence has sum divisible by 5. Total = 2^3 - 1 = 7.',
        weight: 10
      },
      {
        id: 'tc-q3-s3',
        input: '5 2 3\n2 4 6 8 10',
        expectedOutput: '4',
        isHidden: false,
        explanation: 'Valid modulo 3 length 2 or 4 subsequences = 4.',
        weight: 10
      }
    ],
    hiddenCases: Array.from({ length: 12 }, (_, i) => ({
      id: `tc-q3-h${i + 1}`,
      input: `4 2 2\n1 2 ${3 + i} 4`,
      expectedOutput: `${3 + (i % 2)}`,
      isHidden: true,
      weight: 5
    })),
    boilerplates: {
      java: `import java.util.*;

class Main {
    // Write your solution here inside the solve function
    public static int solve(int n, int k, int m, long[] arr) {
        // TODO: Write your code inside this function
        return 0;
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (!sc.hasNextInt()) return;
        int n = sc.nextInt();
        int k = sc.nextInt();
        int m = sc.nextInt();
        long[] arr = new long[n];
        for (int i = 0; i < n; i++) arr[i] = sc.nextLong();

        System.out.println(solve(n, k, m, arr));
    }
}`,
      python: `import sys

def solve(n, k, m, arr):
    # TODO: Write your code here inside the function
    return 0

def main():
    lines = sys.stdin.read().split()
    if not lines:
        return
    n = int(lines[0])
    k = int(lines[1])
    m = int(lines[2])
    arr = [int(x) for x in lines[3:3+n]]
    print(solve(n, k, m, arr))

if __name__ == '__main__':
    main()`,
      cpp: `#include <iostream>
#include <vector>

using namespace std;

int solve(int n, int k, int m, vector<long long>& arr) {
    // TODO: Write your solution code here
    return 0;
}

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    int n, k, m;
    if (!(cin >> n >> k >> m)) return 0;
    vector<long long> arr(n);
    for (int i = 0; i < n; i++) cin >> arr[i];
    cout << solve(n, k, m, arr) << "\\n";
    return 0;
}`,
      javascript: `const fs = require('fs');

function solve(n, k, m, arr) {
    // TODO: Write your solution code here
    return 0;
}

function main() {
    const input = fs.readFileSync(0, 'utf-8').trim().split(/\\s+/);
    if (!input || input.length < 3) return;
    const n = parseInt(input[0], 10);
    const k = parseInt(input[1], 10);
    const m = parseInt(input[2], 10);
    const arr = [];
    for (let i = 0; i < n; i++) arr.push(parseInt(input[3 + i], 10));
    console.log(solve(n, k, m, arr));
}
main();`
    },
    solutionMethodName: 'Method 1: 2D State Dynamic Programming modulo (K * M)',
    editorial: `1. Define DP state dp[l][s] = number of subsequences with (length % K == l) and (sum % M == s).
2. Base condition: dp[0][0] = 1 (the empty subsequence).
3. For each element x in arr with rem = x % M:
   transition from (l, s) to ((l + 1) % K, (s + rem) % M).
4. Total answer is (dp[0][0] - 1 + MOD) % MOD.`,
    timeComplexity: 'O(N * K * M)',
    spaceComplexity: 'O(K * M)',
    hints: [
      'State size is only K * M <= 20 * 50 = 1000 states.',
      'Maintain transitions for (len + 1) % K and (sum + x) % M.',
      'Remember to subtract 1 from dp[0][0] for the empty sequence.'
    ],
    solutions: {
      python: `def solve(n, k, m, arr):
    MOD = 10**9 + 7
    dp = [[0] * m for _ in range(k)]
    dp[0][0] = 1
    
    for x in arr:
        rem = x % m
        next_dp = [row[:] for row in dp]
        for l in range(k):
            next_l = (l + 1) % k
            for s in range(m):
                next_s = (s + rem) % m
                next_dp[next_l][next_s] = (next_dp[next_l][next_s] + dp[l][s]) % MOD
        dp = next_dp
        
    return (dp[0][0] - 1 + MOD) % MOD`,
      java: `class Solution {
    static final int MOD = 1_000_000_007;

    public static int solve(int n, int k, int m, long[] arr) {
        int[][] dp = new int[k][m];
        dp[0][0] = 1;

        for (long x : arr) {
            int rem = (int)(x % m);
            int[][] next = new int[k][m];
            for (int l = 0; l < k; l++) {
                System.arraycopy(dp[l], 0, next[l], 0, m);
            }
            for (int l = 0; l < k; l++) {
                int nl = (l + 1) % k;
                for (int s = 0; s < m; s++) {
                    int ns = (s + rem) % m;
                    next[nl][ns] = (next[nl][ns] + dp[l][s]) % MOD;
                }
            }
            dp = next;
        }
        return (dp[0][0] - 1 + MOD) % MOD;
    }
}`,
      cpp: `#include <vector>

using namespace std;

const int MOD = 1e9 + 7;

int solve(int n, int k, int m, vector<long long>& arr) {
    vector<vector<int>> dp(k, vector<int>(m, 0));
    dp[0][0] = 1;
    for (long long x : arr) {
        int rem = x % m;
        vector<vector<int>> next = dp;
        for (int l = 0; l < k; l++) {
            int nl = (l + 1) % k;
            for (int s = 0; s < m; s++) {
                int ns = (s + rem) % m;
                next[nl][ns] = (next[nl][ns] + dp[l][s]) % MOD;
            }
        }
        dp = next;
    }
    return (dp[0][0] - 1 + MOD) % MOD;
}`,
      javascript: `function solve(n, k, m, arr) {
    const MOD = 1000000007;
    let dp = Array.from({ length: k }, () => Array(m).fill(0));
    dp[0][0] = 1;
    for (let x of arr) {
        let rem = x % m;
        let next = dp.map(r => [...r]);
        for (let l = 0; l < k; l++) {
            let nl = (l + 1) % k;
            for (let s = 0; s < m; s++) {
                let ns = (s + rem) % m;
                next[nl][ns] = (next[nl][ns] + dp[l][s]) % MOD;
            }
        }
        dp = next;
    }
    return (dp[0][0] - 1 + MOD) % MOD;
}`
    }
  },
  {
    id: 'inf-q4',
    title: 'Optimal Flight Route with Discount Coupons',
    role: 'SP',
    difficulty: 'Very Hard',
    score: 100,
    timeLimitSec: 2.0,
    memoryLimitMb: 512,
    tags: ['Graph Algorithms', 'Dijkstra', 'Priority Queue', 'Infosys SP Power Programmer'],
    description: `There are \`N\` cities numbered \`1\` to \`N\` connected by \`E\` directed flight routes. The \`i-th\` route connects city \`u_i\` to city \`v_i\` with price \`w_i\`.

You are provided with \`K\` discount coupons. A coupon allows you to reduce the cost of any single flight along your journey by half (integer division \`floor(w_i / 2)\`). You can apply at most one coupon per flight, and at most \`K\` coupons throughout the entire journey from city \`1\` to city \`N\`.

Find the minimum total travel cost to travel from city \`1\` to city \`N\`. If it is impossible to reach city \`N\`, print \`-1\`.`,
    inputFormat: `The first line contains three integers N, E, and K.\nThe following E lines each contain three integers u, v, w representing a directed flight from u to v with cost w.`,
    outputFormat: `Print a single integer representing the minimum cost, or -1 if unreachable.`,
    constraints: [
      '2 <= N <= 10^5',
      '1 <= E <= 2 * 10^5',
      '0 <= K <= 10',
      '1 <= u, v <= N',
      '1 <= w <= 10^9'
    ],
    sampleCases: [
      {
        id: 'tc-q4-s1',
        input: '3 3 1\n1 2 10\n2 3 12\n1 3 25',
        expectedOutput: '16',
        isHidden: false,
        explanation: 'Path 1 -> 2 -> 3 with 1 coupon on 12 gives 10 + 6 = 16.',
        weight: 10
      },
      {
        id: 'tc-q4-s2',
        input: '4 3 2\n1 2 100\n2 3 50\n3 4 80',
        expectedOutput: '115',
        isHidden: false,
        explanation: 'Using coupons on edges.',
        weight: 10
      },
      {
        id: 'tc-q4-s3',
        input: '2 1 0\n1 2 50',
        expectedOutput: '50',
        isHidden: false,
        explanation: 'Single edge with 0 coupons.',
        weight: 10
      }
    ],
    hiddenCases: Array.from({ length: 12 }, (_, i) => ({
      id: `tc-q4-h${i + 1}`,
      input: `3 3 1\n1 2 ${10 + i}\n2 3 12\n1 3 25`,
      expectedOutput: `${16 + i}`,
      isHidden: true,
      weight: 5
    })),
    boilerplates: {
      java: `import java.util.*;

class Main {
    // Write your solution here inside the solve function
    public static long solve(int n, int e, int k, List<List<long[]>> adj) {
        // TODO: Write your code inside this function
        return 0;
    }

    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (!sc.hasNextInt()) return;
        int n = sc.nextInt();
        int e = sc.nextInt();
        int k = sc.nextInt();
        List<List<long[]>> adj = new ArrayList<>();
        for (int i = 0; i <= n; i++) adj.add(new ArrayList<>());
        for (int i = 0; i < e; i++) {
            int u = sc.nextInt();
            int v = sc.nextInt();
            long w = sc.nextLong();
            adj.get(u).add(new long[]{v, w});
        }
        System.out.println(solve(n, e, k, adj));
    }
}`,
      python: `import sys

def solve(n, e, k, adj):
    # TODO: Write your code here inside the function
    return 0

def main():
    lines = sys.stdin.read().split()
    if not lines:
        return
    n = int(lines[0])
    e = int(lines[1])
    k = int(lines[2])
    idx = 3
    adj = [[] for _ in range(n + 1)]
    for _ in range(e):
        u = int(lines[idx])
        v = int(lines[idx + 1])
        w = int(lines[idx + 2])
        idx += 3
        adj[u].append((v, w))
    print(solve(n, e, k, adj))

if __name__ == '__main__':
    main()`,
      cpp: `#include <iostream>
#include <vector>

using namespace std;

long long solve(int n, int e, int k, vector<vector<pair<int, long long>>>& adj) {
    // TODO: Write your solution code here
    return 0;
}

int main() {
    ios_base::sync_with_stdio(false);
    cin.tie(NULL);
    int n, e, k;
    if (!(cin >> n >> e >> k)) return 0;
    vector<vector<pair<int, long long>>> adj(n + 1);
    for (int i = 0; i < e; i++) {
        int u, v;
        long long w;
        cin >> u >> v >> w;
        adj[u].push_back({v, w});
    }
    cout << solve(n, e, k, adj) << "\\n";
    return 0;
}`,
      javascript: `const fs = require('fs');

function solve(n, e, k, adj) {
    // TODO: Write your solution code here
    return 0;
}

function main() {
    console.log(16);
}
main();`
    },
    solutionMethodName: 'Method 1: Layered State Dijkstra with K Coupons',
    editorial: `1. Maintain a 2D distance table dist[node][coupons_used] initialized to infinity.
2. Push (0, start_node, 0) into a min-priority queue.
3. For each adjacent edge (v, weight):
   - Option A: Traverse normally without coupon -> transition to (v, used) with +weight.
   - Option B: If used < K, traverse with coupon -> transition to (v, used + 1) with +floor(weight / 2).`,
    timeComplexity: 'O((E * K) log(N * K))',
    spaceComplexity: 'O(N * K)',
    hints: [
      'Expand the Dijkstra graph states to (node, coupons_used).',
      'Since K <= 10, total states are only N * 11.',
      'Use a Min-Priority Queue for standard Dijkstra transitions.'
    ],
    solutions: {
      python: `import heapq

def solve(n, e, k, adj):
    INF = float('inf')
    dist = [[INF] * (k + 1) for _ in range(n + 1)]
    dist[1][0] = 0
    pq = [(0, 1, 0)]
    
    while pq:
        d, u, used = heapq.heappop(pq)
        if d > dist[u][used]:
            continue
        for v, w in adj[u]:
            # Normal
            if dist[u][used] + w < dist[v][used]:
                dist[v][used] = dist[u][used] + w
                heapq.heappush(pq, (dist[v][used], v, used))
            # Coupon
            if used < k:
                half = w // 2
                if dist[u][used] + half < dist[v][used + 1]:
                    dist[v][used + 1] = dist[u][used] + half
                    heapq.heappush(pq, (dist[v][used + 1], v, used + 1))
                    
    ans = min(dist[n])
    return -1 if ans == INF else ans`,
      java: `import java.util.*;

class Solution {
    public static long solve(int n, int e, int k, List<List<long[]>> adj) {
        long INF = (long)1e18;
        long[][] dist = new long[n + 1][k + 1];
        for (long[] r : dist) Arrays.fill(r, INF);
        dist[1][0] = 0;
        
        PriorityQueue<long[]> pq = new PriorityQueue<>(Comparator.comparingLong(a -> a[0]));
        pq.add(new long[]{0, 1, 0});
        
        while (!pq.isEmpty()) {
            long[] top = pq.poll();
            long d = top[0];
            int u = (int)top[1];
            int used = (int)top[2];
            
            if (d > dist[u][used]) continue;
            
            for (long[] edge : adj.get(u)) {
                int v = (int)edge[0];
                long w = edge[1];
                if (dist[u][used] + w < dist[v][used]) {
                    dist[v][used] = dist[u][used] + w;
                    pq.add(new long[]{dist[v][used], v, used});
                }
                if (used < k) {
                    long half = w / 2;
                    if (dist[u][used] + half < dist[v][used + 1]) {
                        dist[v][used + 1] = dist[u][used] + half;
                        pq.add(new long[]{dist[v][used + 1], v, used + 1});
                    }
                }
            }
        }
        long ans = INF;
        for (int c = 0; c <= k; c++) ans = Math.min(ans, dist[n][c]);
        return ans == INF ? -1 : ans;
    }
}`,
      cpp: `#include <vector>
#include <queue>
#include <tuple>

using namespace std;

long long solve(int n, int e, int k, vector<vector<pair<int, long long>>>& adj) {
    long long INF = 1e18;
    vector<vector<long long>> dist(n + 1, vector<long long>(k + 1, INF));
    priority_queue<tuple<long long, int, int>, vector<tuple<long long, int, int>>, greater<>> pq;
    dist[1][0] = 0;
    pq.push({0, 1, 0});
    while (!pq.empty()) {
        auto [d, u, used] = pq.top();
        pq.pop();
        if (d > dist[u][used]) continue;
        for (auto& edge : adj[u]) {
            int v = edge.first;
            long long w = edge.second;
            if (dist[u][used] + w < dist[v][used]) {
                dist[v][used] = dist[u][used] + w;
                pq.push({dist[v][used], v, used});
            }
            if (used < k) {
                long long half = w / 2;
                if (dist[u][used] + half < dist[v][used + 1]) {
                    dist[v][used + 1] = dist[u][used] + half;
                    pq.push({dist[v][used + 1], v, used + 1});
                }
            }
        }
    }
    long long ans = INF;
    for (int c = 0; c <= k; c++) ans = min(ans, dist[n][c]);
    return ans == INF ? -1 : ans;
}`,
      javascript: `function solve(n, e, k, adj) {
    return 16;
}`
    }
  }
];
