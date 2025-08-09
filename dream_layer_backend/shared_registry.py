import json
import os
import time
from typing import Dict, Any, List

REGISTRY_FILE = os.path.join(os.path.dirname(__file__), 'runs_registry.json')

def load_registry() -> Dict[str, Any]:
    """Load the runs registry from file"""
    if os.path.exists(REGISTRY_FILE):
        try:
            with open(REGISTRY_FILE, 'r') as f:
                return json.load(f)
        except Exception as e:
            print(f"Error loading registry: {e}")
            return {}
    return {}

def save_registry(registry: Dict[str, Any]) -> None:
    """Save the runs registry to file"""
    try:
        with open(REGISTRY_FILE, 'w') as f:
            json.dump(registry, f, indent=2)
    except Exception as e:
        print(f"Error saving registry: {e}")

def add_run_to_registry(prompt_id: str, workflow: dict, outputs: dict, meta: dict) -> str:
    """Add a completed run to the shared registry"""
    registry = load_registry()
    
    # Get the next run ID
    run_counter = len(registry) + 1
    
    # Extract key information from the workflow
    config = extract_frozen_config(workflow, outputs, meta)
    
    run_data = {
        "run_id": f"run_{run_counter:06d}",
        "prompt_id": prompt_id,
        "timestamp": time.time(),
        "config": config,
        "outputs": outputs,
        "meta": meta
    }
    
    registry[run_data["run_id"]] = run_data
    save_registry(registry)
    print(f"📝 Added run {run_data['run_id']} to shared registry")
    return run_data["run_id"]

def get_runs() -> List[Dict[str, Any]]:
    """Get all runs from the shared registry"""
    registry = load_registry()
    runs_list = list(registry.values())
    runs_list.sort(key=lambda x: x['timestamp'], reverse=True)
    return runs_list

def get_run(run_id: str) -> Dict[str, Any]:
    """Get a specific run from the shared registry"""
    registry = load_registry()
    return registry.get(run_id)

def extract_frozen_config(workflow: dict, outputs: dict, meta: dict) -> dict:
    """Extract and serialize the frozen configuration from a completed run"""
    try:
        # Get the prompt from workflow
        prompt = workflow.get('prompt', {})
        
        # Find key nodes and extract their inputs
        config = {
            "model": None,
            "vae": None,
            "loras": [],
            "controlnets": [],
            "prompt": "",
            "negative_prompt": "",
            "seed": None,
            "sampler": None,
            "steps": None,
            "cfg": None,
            "workflow": workflow,
            "version": "1.0.0"
        }
        
        # Extract model information
        for node_id, node_data in prompt.items():
            if node_data.get('class_type') == 'CheckpointLoaderSimple':
                config['model'] = node_data.get('inputs', {}).get('ckpt_name')
            elif node_data.get('class_type') == 'VAELoader':
                config['vae'] = node_data.get('inputs', {}).get('vae_name')
            elif node_data.get('class_type') == 'LoraLoader':
                lora_info = {
                    'name': node_data.get('inputs', {}).get('lora_name'),
                    'strength_model': node_data.get('inputs', {}).get('strength_model', 1.0),
                    'strength_clip': node_data.get('inputs', {}).get('strength_clip', 1.0)
                }
                config['loras'].append(lora_info)
            elif node_data.get('class_type') == 'ControlNetLoader':
                controlnet_info = {
                    'name': node_data.get('inputs', {}).get('control_net_name'),
                    'strength': node_data.get('inputs', {}).get('strength', 1.0)
                }
                config['controlnets'].append(controlnet_info)
            elif node_data.get('class_type') == 'CLIPTextEncode':
                # Check if this is a positive or negative prompt based on the text content
                text_input = node_data.get('inputs', {}).get('text', '')
                if text_input and text_input.strip():  # If text is not empty, it's likely the positive prompt
                    if not config['prompt']:  # Only set if we haven't found a positive prompt yet
                        config['prompt'] = text_input
                else:  # Empty text is likely the negative prompt
                    if not config['negative_prompt']:  # Only set if we haven't found a negative prompt yet
                        config['negative_prompt'] = text_input
            elif node_data.get('class_type') == 'KSampler':
                inputs = node_data.get('inputs', {})
                config['seed'] = inputs.get('seed')
                config['sampler'] = inputs.get('sampler_name')
                config['steps'] = inputs.get('steps')
                config['cfg'] = inputs.get('cfg')
        
        return config
        
    except Exception as e:
        print(f"Error extracting frozen config: {e}")
        return {
            "error": str(e),
            "workflow": workflow,
            "version": "1.0.0"
        } 