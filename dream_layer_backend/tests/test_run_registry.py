import pytest
import json
import time
from unittest.mock import patch, MagicMock
import sys
import os

# Add the parent directory to the path so we can import dream_layer
current_dir = os.path.dirname(os.path.abspath(__file__))
parent_dir = os.path.dirname(current_dir)
sys.path.insert(0, parent_dir)

from dream_layer import app, runs_registry, add_run_to_registry, extract_frozen_config

@pytest.fixture
def client():
    """Create a test client for the Flask app"""
    app.config['TESTING'] = True
    with app.test_client() as client:
        yield client

@pytest.fixture
def sample_workflow():
    """Sample workflow for testing"""
    return {
        "prompt": {
            "1": {
                "class_type": "CheckpointLoaderSimple",
                "inputs": {
                    "ckpt_name": "test_model.safetensors"
                }
            },
            "2": {
                "class_type": "VAELoader",
                "inputs": {
                    "vae_name": "test_vae.safetensors"
                }
            },
            "3": {
                "class_type": "CLIPTextEncode",
                "inputs": {
                    "prompt": "A beautiful landscape",
                    "text": "blurry, low quality"
                }
            },
            "4": {
                "class_type": "KSampler",
                "inputs": {
                    "seed": 12345,
                    "sampler_name": "euler",
                    "steps": 20,
                    "cfg": 7.5
                }
            },
            "5": {
                "class_type": "LoraLoader",
                "inputs": {
                    "lora_name": "test_lora.safetensors",
                    "strength_model": 0.8,
                    "strength_clip": 0.9
                }
            }
        }
    }

@pytest.fixture
def sample_outputs():
    """Sample outputs for testing"""
    return {
        "images": [
            {
                "filename": "test_image_1.png",
                "url": "http://localhost:5001/api/images/test_image_1.png"
            }
        ]
    }

@pytest.fixture
def sample_meta():
    """Sample metadata for testing"""
    return {
        "batch_size": 1,
        "iterations": 1
    }

class TestRunRegistry:
    """Test cases for the Run Registry functionality"""

    def test_add_run_to_registry(self, sample_workflow, sample_outputs, sample_meta):
        """Test adding a run to the registry"""
        # Clear registry before test
        runs_registry.clear()
        
        prompt_id = "test_prompt_123"
        run_id = add_run_to_registry(prompt_id, sample_workflow, sample_outputs, sample_meta)
        
        # Check that run was added
        assert run_id in runs_registry
        assert runs_registry[run_id]["prompt_id"] == prompt_id
        assert runs_registry[run_id]["outputs"] == sample_outputs
        assert runs_registry[run_id]["meta"] == sample_meta
        assert "timestamp" in runs_registry[run_id]
        assert "config" in runs_registry[run_id]

    def test_extract_frozen_config_required_keys(self, sample_workflow, sample_outputs, sample_meta):
        """Test that all required keys exist in extracted config"""
        config = extract_frozen_config(sample_workflow, sample_outputs, sample_meta)
        
        # Check required keys exist
        required_keys = [
            "model", "vae", "loras", "controlnets", "prompt", 
            "negative_prompt", "seed", "sampler", "steps", 
            "cfg", "workflow", "version"
        ]
        
        for key in required_keys:
            assert key in config, f"Required key '{key}' missing from config"

    def test_extract_frozen_config_model_extraction(self, sample_workflow, sample_outputs, sample_meta):
        """Test that model information is correctly extracted"""
        config = extract_frozen_config(sample_workflow, sample_outputs, sample_meta)
        
        assert config["model"] == "test_model.safetensors"
        assert config["vae"] == "test_vae.safetensors"
        assert config["prompt"] == "A beautiful landscape"
        assert config["negative_prompt"] == "blurry, low quality"
        assert config["seed"] == 12345
        assert config["sampler"] == "euler"
        assert config["steps"] == 20
        assert config["cfg"] == 7.5

    def test_extract_frozen_config_lora_extraction(self, sample_workflow, sample_outputs, sample_meta):
        """Test that LoRA information is correctly extracted"""
        config = extract_frozen_config(sample_workflow, sample_outputs, sample_meta)
        
        assert len(config["loras"]) == 1
        lora = config["loras"][0]
        assert lora["name"] == "test_lora.safetensors"
        assert lora["strength_model"] == 0.8
        assert lora["strength_clip"] == 0.9

    def test_extract_frozen_config_empty_values(self):
        """Test handling of empty/null values without crashes"""
        empty_workflow = {
            "prompt": {
                "1": {
                    "class_type": "CheckpointLoaderSimple",
                    "inputs": {}
                }
            }
        }
        
        # Should not crash with empty inputs
        config = extract_frozen_config(empty_workflow, {}, {})
        
        # Check that empty values are handled gracefully
        assert config["model"] is None
        assert config["vae"] is None
        assert config["prompt"] == ""
        assert config["negative_prompt"] == ""
        assert config["seed"] is None
        assert config["sampler"] is None
        assert config["steps"] is None
        assert config["cfg"] is None

    def test_extract_frozen_config_missing_nodes(self):
        """Test handling of workflows with missing node types"""
        minimal_workflow = {
            "prompt": {
                "1": {
                    "class_type": "CheckpointLoaderSimple",
                    "inputs": {
                        "ckpt_name": "test_model.safetensors"
                    }
                }
            }
        }
        
        config = extract_frozen_config(minimal_workflow, {}, {})
        
        # Should handle missing nodes gracefully
        assert config["model"] == "test_model.safetensors"
        assert config["vae"] is None
        assert config["loras"] == []
        assert config["controlnets"] == []

    def test_extract_frozen_config_error_handling(self):
        """Test error handling in config extraction"""
        # Create a workflow that will cause an error
        problematic_workflow = {
            "prompt": {
                "1": {
                    "class_type": "CheckpointLoaderSimple",
                    "inputs": None  # This will cause an error
                }
            }
        }
        
        # Should not crash, should return error config
        config = extract_frozen_config(problematic_workflow, {}, {})
        
        assert "error" in config
        assert config["version"] == "1.0.0"

class TestRunRegistryAPI:
    """Test cases for the Run Registry API endpoints"""

    def test_get_runs_empty(self, client):
        """Test getting runs when registry is empty"""
        # Clear registry
        runs_registry.clear()
        
        response = client.get('/api/runs')
        assert response.status_code == 200
        
        data = json.loads(response.data)
        assert data["success"] is True
        assert data["runs"] == []
        assert data["total"] == 0

    def test_get_runs_with_data(self, client, sample_workflow, sample_outputs, sample_meta):
        """Test getting runs when registry has data"""
        # Clear registry and add a test run
        runs_registry.clear()
        add_run_to_registry("test_prompt", sample_workflow, sample_outputs, sample_meta)
        
        response = client.get('/api/runs')
        assert response.status_code == 200
        
        data = json.loads(response.data)
        assert data["success"] is True
        assert len(data["runs"]) == 1
        assert data["total"] == 1
        
        run = data["runs"][0]
        assert "run_id" in run
        assert "timestamp" in run
        assert "model" in run
        assert "prompt" in run

    def test_get_run_success(self, client, sample_workflow, sample_outputs, sample_meta):
        """Test getting a specific run successfully"""
        # Clear registry and add a test run
        runs_registry.clear()
        run_id = add_run_to_registry("test_prompt", sample_workflow, sample_outputs, sample_meta)
        
        response = client.get(f'/api/runs/{run_id}')
        assert response.status_code == 200
        
        data = json.loads(response.data)
        assert data["success"] is True
        assert data["run"]["run_id"] == run_id
        assert data["run"]["prompt_id"] == "test_prompt"

    def test_get_run_not_found(self, client):
        """Test getting a run that doesn't exist"""
        response = client.get('/api/runs/nonexistent_run')
        assert response.status_code == 404
        
        data = json.loads(response.data)
        assert data["success"] is False
        assert "error" in data

    def test_runs_sorted_by_timestamp(self, client, sample_workflow, sample_outputs, sample_meta):
        """Test that runs are sorted by timestamp (newest first)"""
        # Clear registry and add multiple runs with different timestamps
        runs_registry.clear()
        
        # Add first run
        add_run_to_registry("prompt1", sample_workflow, sample_outputs, sample_meta)
        time.sleep(0.1)  # Small delay to ensure different timestamps
        
        # Add second run
        add_run_to_registry("prompt2", sample_workflow, sample_outputs, sample_meta)
        
        response = client.get('/api/runs')
        assert response.status_code == 200
        
        data = json.loads(response.data)
        runs = data["runs"]
        
        # Check that runs are sorted by timestamp (newest first)
        assert len(runs) == 2
        assert runs[0]["timestamp"] > runs[1]["timestamp"]

    def test_run_id_format(self, sample_workflow, sample_outputs, sample_meta):
        """Test that run IDs follow the expected format"""
        runs_registry.clear()
        
        run_id = add_run_to_registry("test_prompt", sample_workflow, sample_outputs, sample_meta)
        
        # Check format: run_XXXXXX where X is a digit
        assert run_id.startswith("run_")
        assert len(run_id) == 10  # "run_" + 6 digits
        assert run_id[4:].isdigit()

    def test_run_counter_increment(self, sample_workflow, sample_outputs, sample_meta):
        """Test that run counter increments properly"""
        runs_registry.clear()
        
        # Add multiple runs
        run_id1 = add_run_to_registry("prompt1", sample_workflow, sample_outputs, sample_meta)
        run_id2 = add_run_to_registry("prompt2", sample_workflow, sample_outputs, sample_meta)
        run_id3 = add_run_to_registry("prompt3", sample_workflow, sample_outputs, sample_meta)
        
        # Extract numbers from run IDs
        num1 = int(run_id1.split("_")[1])
        num2 = int(run_id2.split("_")[1])
        num3 = int(run_id3.split("_")[1])
        
        # Check that they increment by 1
        assert num2 == num1 + 1
        assert num3 == num2 + 1 