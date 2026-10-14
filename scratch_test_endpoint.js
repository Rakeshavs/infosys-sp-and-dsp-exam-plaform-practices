async function testLocalAiEndpoint() {
  const res = await fetch('http://localhost:5000/api/ai/synthesize', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt: 'Given array of size N, find maximum subarray sum with at most 1 deletion.'
    })
  });
  console.log('Status:', res.status);
  const data = await res.json();
  console.log('Success:', data.success);
  console.log('Title:', data.question?.title);
  console.log('Role:', data.question?.role, '| Diff:', data.question?.difficulty);
  console.log('Approaches count:', data.question?.solutionApproaches?.length);
}

testLocalAiEndpoint();
