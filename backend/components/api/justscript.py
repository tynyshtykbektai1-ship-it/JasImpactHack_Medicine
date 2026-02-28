from google import genai

client = genai.Client(api_key="AIzaSyCQGjzcysYBcosLmfyBSMsaRmAgBmgq9HA")

response = client.models.generate_content(
    model="gemini-3-flash-preview",
    contents="Who is the author of the book 'The Great Gatsby'?",
)

print(response.text)